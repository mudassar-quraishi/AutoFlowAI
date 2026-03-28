from event_bus import bus, EventTypes
from agents import extraction, structuring, assignment, decision, coordination, correction

def setup_orchestration():
    """
    Subscribes the autonomous agents to their respective Pub/Sub state changes.
    This creates an entirely decoupled event-driven architecture.
    """
    # 1. Ingestion triggers Extraction
    bus.subscribe(EventTypes.TRANSCRIPT_RECEIVED, extraction.handle_transcript)
    
    # 2. Raw JSON triggers Structuring & Saving
    bus.subscribe(EventTypes.TASK_EXTRACTED, structuring.handle_extracted_task)
    
    # 3. DB Save triggers Coordination (Human-in-the-loop)
    bus.subscribe(EventTypes.TASK_SAVED, coordination.handle_task_saved)
    
    # 4. DB Save triggers AI Assignment Routing
    bus.subscribe(EventTypes.TASK_SAVED, assignment.handle_unassigned_task)
    
    # 5. Watchdog timeouts trigger Escalation Logic
    bus.subscribe(EventTypes.TASK_DELAYED, decision.handle_escalation)

    # 6. Failures trigger Self-Correction
    bus.subscribe(EventTypes.EVENT_FAILED, correction.handle_event_failure)

