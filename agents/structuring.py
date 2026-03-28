from event_bus import bus, EventTypes
from database import SessionLocal
import models
from datetime import datetime

async def handle_extracted_task(data: dict):
    raw = data.get("raw_task")
    if not raw: return
    
    db = SessionLocal()
    try:
        parsed_deadline = None
        if raw.get("deadline") and str(raw["deadline"]).lower() not in ["none", "null", "unknown"]:
            try:
                # Basic string parsing for now. Advanced versions use LLM formatting.
                parsed_deadline = datetime.strptime(str(raw["deadline"])[:10], "%Y-%m-%d")
            except:
                parsed_deadline = None

        db_task = models.Task(
            title=raw.get("task")[:50] + "..." if len(raw.get("task", "")) > 50 else raw.get("task", "Untitled Task"),
            description=raw.get("task"),
            owner=raw.get("owner"),
            deadline=parsed_deadline,
            priority=raw.get("priority", "normal"),
            status="todo",
            confidence=str(raw.get("confidence", 1.0))
        )
        db.add(db_task)
        
        # Log event natively to UI Audit Stream
        audit = models.AuditLog(
            agent_name="Structuring Agent",
            event_type="TASK_CREATED",
            details=f"Normalized extracted task state into Postgres."
        )
        db.add(audit)
        
        db.commit()
        db.refresh(db_task)
        
        # Emit DB-Saved event
        await bus.publish(EventTypes.TASK_SAVED, {"task_id": db_task.id})
        
    finally:
        db.close()
