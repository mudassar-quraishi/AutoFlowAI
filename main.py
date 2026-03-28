from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from database import engine, get_db, Base
import models
from pydantic import BaseModel
import asyncio
import os
import datetime
from dotenv import load_dotenv
from fastapi.security import OAuth2PasswordRequestForm
import auth

load_dotenv()

from orchestrator import setup_orchestration
from worker import deadline_watchdog
from event_bus import bus, EventTypes

app = FastAPI(title="AutoFlow V4 Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    Base.metadata.create_all(bind=engine)
    setup_orchestration()
    asyncio.create_task(deadline_watchdog())
    
    db = next(get_db())
    
    # Resume pending events
    import json
    from event_bus import bus
    pending_events = db.query(models.EventQueue).filter(models.EventQueue.status == "pending").all()
    for ev in pending_events:
        await bus.publish(ev.event_type, json.loads(ev.payload_json), event_id=ev.id)
    
    # Seed Data safely
    db = next(get_db())
    if not db.query(models.User).first():
        default_pw = auth.get_password_hash("password123")
        db.add_all([
            models.User(name="Admin", email="admin@corp.com", role="ADMIN", hashed_password=default_pw),
            models.User(name="Alice", email="alice@corp.com", role="Frontend Developer", hashed_password=default_pw),
            models.User(name="Bob", email="bob@corp.com", role="Backend Engineer", hashed_password=default_pw),
            models.User(name="Charlie", email="charlie@corp.com", role="Product Manager", hashed_password=default_pw),
            models.User(name="Dana", email="dana@corp.com", role="UX Designer", hashed_password=default_pw)
        ])
        db.commit()

class MeetingPayload(BaseModel):
    transcript: str

class UserCreate(BaseModel):
    name: str
    email: str
    password: str
    role: str = "EMPLOYEE"

@app.post("/signup")
def signup(user: UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed_pw = auth.get_password_hash(user.password)
    new_user = models.User(name=user.name, email=user.email, role=user.role, hashed_password=hashed_pw)
    db.add(new_user)
    db.commit()
    return {"message": "User created successfully"}

@app.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer", "user": {"id": user.id, "email": user.email, "role": user.role, "name": user.name}}

@app.get("/users/me")
def get_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

@app.post("/meetings")
async def process_meeting(payload: MeetingPayload):
    # Emit purely async event instead of blocking the main thread
    await bus.publish(EventTypes.TRANSCRIPT_RECEIVED, {"transcript": payload.transcript})
    return {"status": "success", "message": "Transcript received. AI Agents working asynchronously."}

@app.get("/tasks")
def get_tasks(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    return db.query(models.Task).order_by(models.Task.created_at.desc()).all()

@app.get("/tasks/me")
def get_my_tasks(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    return db.query(models.Task).filter(models.Task.owner == current_user.name).order_by(models.Task.created_at.desc()).all()

@app.get("/tasks/approvals")
def get_pending_approvals(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not authorized")
    return db.query(models.Task).filter(models.Task.requires_human_approval == True).order_by(models.Task.created_at.desc()).all()

@app.post("/tasks/{task_id}/approve")
def approve_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not authorized")
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if task:
        task.requires_human_approval = False
        task.status = "todo"
        db.commit()
    return {"status": "approved"}

@app.post("/tasks/{task_id}/reject")
def reject_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not authorized")
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if task:
        db.delete(task)
        db.commit()
    return {"status": "rejected"}

@app.get("/users")
def list_users(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not authorized")
    return db.query(models.User).all()

@app.post("/users")
def add_user(user: UserCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not authorized")
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed_pw = auth.get_password_hash(user.password)
    new_user = models.User(name=user.name, email=user.email, role=user.role, hashed_password=hashed_pw)
    db.add(new_user)
    db.commit()
    return {"message": "User added successfully"}

@app.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not authorized")
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if user:
        if user.email == "admin@corp.com":
            raise HTTPException(status_code=400, detail="Cannot delete super-admin")
        db.delete(user)
        db.commit()
    return {"status": "deleted"}

@app.get("/stats")
def get_stats(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    total_tasks = db.query(models.Task).count()
    active_workflows = db.query(models.Task).filter(models.Task.status.in_(["todo", "in_progress"])).count()
    critical_tasks = db.query(models.Task).filter(models.Task.status.in_(["delayed", "escalated"])).count()
    needs_approval = db.query(models.Task).filter(models.Task.requires_human_approval == True).count()
    
    # Calculate System Health
    completed_tasks = db.query(models.Task).filter(models.Task.status == "done").count()
    completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 100
    
    avg_confidence = 0.0
    tasks_with_conf = db.query(models.Task).filter(models.Task.confidence != None).all()
    if tasks_with_conf:
        avg_confidence = sum([float(t.confidence) for t in tasks_with_conf]) / len(tasks_with_conf)

    # Simple employee load: count of tasks per employee
    users = db.query(models.User).all()
    emp_load = []
    for u in users:
        load = db.query(models.Task).filter(models.Task.owner == u.name, models.Task.status != "done").count()
        emp_load.append({
            "name": u.name,
            "role": u.role,
            "tasks": load,
            "id": u.id,
            "email": u.email
        })

    return {
        "total_tasks": total_tasks,
        "active_workflows": active_workflows,
        "critical_tasks": critical_tasks,
        "needs_approval": needs_approval,
        "system_health": round(completion_rate, 1),
        "avg_confidence": round(avg_confidence, 2),
        "employee_load": emp_load
    }


@app.patch("/tasks/{task_id}")
def update_task_status(task_id: int, status: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if task:
        task.status = status
        db.commit()
    return {"status": "updated"}

@app.get("/audit")
def get_audit(db: Session = Depends(get_db)):
    return db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).all()

@app.post("/simulate-delay")
def simulate_delay(db: Session = Depends(get_db)):

    # Immediately crash all active tasks into the past for demo purposes
    tasks = db.query(models.Task).filter(models.Task.status.in_(["todo", "in_progress"])).all()
    for t in tasks:
        t.deadline = datetime.datetime.utcnow() - datetime.timedelta(days=1)
    db.commit()
    return {"status": "Simulated Delay Injected"}

from fastapi.responses import FileResponse

@app.middleware("http")
async def add_process_time_header(request, call_next):
    response = await call_next(request)
    return response

# Serve frontend build
os.makedirs("frontend/dist", exist_ok=True)
app.mount("/assets", StaticFiles(directory="frontend/dist/assets"), name="assets")

@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    # Only serve index.html if it's not an internal API call (which we don't prefix here, but we should be careful)
    # Since our API routes are defined above, and FastAPI matches in order, 
    # any path that reached here is not an API route.
    
    file_path = os.path.join("frontend/dist", full_path)
    if os.path.isfile(file_path):
        return FileResponse(file_path)
        
    return FileResponse("frontend/dist/index.html")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

