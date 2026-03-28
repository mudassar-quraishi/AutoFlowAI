from event_bus import bus, EventTypes
from database import SessionLocal
import models
from google import genai
import json

async def handle_unassigned_task(data: dict):
    task_id = data.get("task_id")
    if not task_id: return
    
    db = SessionLocal()
    try:
        task = db.query(models.Task).filter(models.Task.id == task_id).first()
        if not task or task.owner:
            return 
            
        users = db.query(models.User).all()
        if not users:
            task.owner = "Unassigned"
            db.commit()
            return
            
        emp_list = "\n".join([f"{u.name} ({u.role})" for u in users])
        client = genai.Client()
        prompt = f"Task: {task.description}\nAvailable Users:\n{emp_list}\nPick the most appropriate user based on their role. Reply ONLY with valid JSON exactly like: {{\"name\": \"user_name\"}}"
        
        try:
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt,
                config={'response_mime_type': 'application/json', 'temperature': 0.1}
            )
            res = json.loads(response.text)
            task.owner = res.get("name", users[0].name)
            
            audit = models.AuditLog(
                task_id=task.id,
                agent_name="Assignment Agent",
                event_type="OWNER_ASSIGNED",
                details=f"Intelligently routed task to {task.owner} based on role analysis."
            )
            db.add(audit)
            db.commit()
        except:
            pass
    finally:
        db.close()
