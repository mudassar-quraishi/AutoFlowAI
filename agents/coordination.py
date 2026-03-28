from event_bus import bus, EventTypes
from database import SessionLocal
import models

async def handle_task_saved(data: dict):
    task_id = data.get("task_id")
    if not task_id: return
    
    db = SessionLocal()
    try:
        task = db.query(models.Task).filter(models.Task.id == task_id).first()
        if not task: return
        
        # Human-in-the-loop logic:
        # 1. Low confidence extraction
        # 2. High priority items
        # 3. Sensitive topics (can be expanded with LLM analysis)
        
        needs_approval = False
        reason = ""
        
        confidence_val = 1.0
        try:
            confidence_val = float(task.confidence)
        except:
            pass
            
        if confidence_val < 0.8:
            needs_approval = True
            reason = f"Low extraction confidence ({confidence_val})."
        elif task.priority == "high":
            needs_approval = True
            reason = "High priority task requires managerial oversight."
            
        if needs_approval:
            task.requires_human_approval = True
            task.status = "approval_required"
            
            audit = models.AuditLog(
                task_id=task.id,
                agent_name="Coordination Agent",
                event_type="APPROVAL_REQUIRED",
                details=f"Flagged for human review. Reason: {reason}"
            )
            db.add(audit)
            db.commit()
            
            await bus.publish(EventTypes.TASK_DELAYED, {"task_id": task.id, "reason": "Awaiting human approval"})
            
    finally:
        db.close()
