from database import SessionLocal
import models
from event_bus import bus, EventTypes

async def handle_escalation(data: dict):
    task_id = data.get("task_id")
    
    db = SessionLocal()
    try:
        task = db.query(models.Task).filter(models.Task.id == task_id).first()
        if not task: return
        
        # Here we could call an LLM to decide whether to 'reassign' or 'escalate'
        # For immediate stability in this baseline, we auto-escalate it.
        task.status = "escalated"
        
        audit = models.AuditLog(
            task_id=task.id,
            agent_name="Decision Agent",
            event_type="ESCALATION_TRIGGERED",
            details=f"Task owner ({task.owner}) has breached response limits. Escalated to Manager."
        )
        db.add(audit)
        db.commit()
    finally:
        db.close()
