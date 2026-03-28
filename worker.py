import asyncio
from database import SessionLocal
import models
from datetime import datetime
from event_bus import bus, EventTypes

async def deadline_watchdog():
    """
    Persistent background worker that acts like an asynchronous Cron.
    Sweeps the database every 10 seconds checking deadline conditions.
    Fires DELAYED events when breaches occur.
    """
    while True:
        try:
            db = SessionLocal()
            now = datetime.utcnow()
            overdue_tasks = db.query(models.Task).filter(
                models.Task.status.in_(["todo", "in_progress"]),
                models.Task.deadline < now
            ).all()
            
            for task in overdue_tasks:
                task.status = "delayed" # State mutation
                
                audit = models.AuditLog(
                    task_id=task.id,
                    agent_name="Watchdog Worker",
                    event_type="DELAY_DETECTED",
                    details=f"Task '{task.title}' missed its deadline."
                )
                db.add(audit)
                db.commit()
                
                # Emit to Event Bus for the Decision Agent
                await bus.publish(EventTypes.TASK_DELAYED, {"task_id": task.id})
                
        except Exception as e:
            print(f"Watchdog error: {e}")
        finally:
            if 'db' in locals():
                db.close()
                
        await asyncio.sleep(10) # 10s tick rate
