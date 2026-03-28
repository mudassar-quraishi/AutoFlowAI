import asyncio
from typing import Callable, Dict, List
import json
from database import SessionLocal
import models
import traceback

class EventBus:
    """
    A persistent, asynchronous Mock of Redis Pub/Sub.
    Saves events to the `event_queue` table before creating an async task,
    ensuring no events are lost on crash.
    """
    def __init__(self):
        self.subscribers: Dict[str, List[Callable]] = {}

    def subscribe(self, event_type: str, callback: Callable):
        if event_type not in self.subscribers:
            self.subscribers[event_type] = []
        self.subscribers[event_type].append(callback)

    async def _run_and_ack(self, event_id: int, callback: Callable, data: dict):
        try:
            await callback(data)
            db = SessionLocal()
            event = db.query(models.EventQueue).filter(models.EventQueue.id == event_id).first()
            if event:
                event.status = "processed"
                db.commit()
            db.close()
        except Exception as e:
            print(f"Event {event_id} failed: {e}")
            traceback.print_exc()
            db = SessionLocal()
            event = db.query(models.EventQueue).filter(models.EventQueue.id == event_id).first()
            if event:
                event.status = "failed"
                db.commit()
            db.close()
            # Publish failure event for the Self-Correction Agent
            await self.publish(EventTypes.EVENT_FAILED, {"event_id": event_id, "error": str(e)})

    async def publish(self, event_type: str, data: dict, event_id: int = None):
        if event_id is None:
            db = SessionLocal()
            new_event = models.EventQueue(
                event_type=event_type,
                payload_json=json.dumps(data)
            )
            db.add(new_event)
            db.commit()
            event_id = new_event.id
            db.close()

        if event_type in self.subscribers:
            for callback in self.subscribers[event_type]:
                asyncio.create_task(self._run_and_ack(event_id, callback, data))

# Global application event bus
bus = EventBus()

# Centralized Event Constants for typing and scaling
class EventTypes:
    TRANSCRIPT_RECEIVED = "TRANSCRIPT_RECEIVED"
    TASK_EXTRACTED = "TASK_EXTRACTED"
    TASK_ASSIGNED = "TASK_ASSIGNED"
    TASK_SAVED = "TASK_SAVED"
    TASK_DELAYED = "TASK_DELAYED"
    ESCALATION_TRIGGERED = "ESCALATION_TRIGGERED"
    EVENT_FAILED = "EVENT_FAILED"

