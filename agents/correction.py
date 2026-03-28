from event_bus import bus, EventTypes
from database import SessionLocal
import models
from google import genai
import json

async def handle_event_failure(data: dict):
    event_id = data.get("event_id")
    error = data.get("error")
    if not event_id: return
    
    db = SessionLocal()
    try:
        event = db.query(models.EventQueue).filter(models.EventQueue.id == event_id).first()
        if not event: return
        
        # Analyze failure with Gemini
        client = genai.Client()
        prompt = f"Event Type: {event.event_type}\nPayload: {event.payload_json}\nError: {error}\n\nPlease provide a corrected JSON payload for this event if possible, or suggest why it failed. Reply ONLY with valid JSON exactly like: {{\"corrected_payload\": {{...}}, \"can_retry\": true/false, \"reason\": \"...\"}}"
        
        try:
            response = client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt,
                config={'response_mime_type': 'application/json', 'temperature': 0.1}
            )
            res = json.loads(response.text)
            
            if res.get("can_retry") and res.get("corrected_payload"):
                event.payload_json = json.dumps(res["corrected_payload"])
                event.status = "pending" # Mark for retry
                
                audit = models.AuditLog(
                    agent_name="Self-Correction Agent",
                    event_type="EVENT_RECOVERY",
                    details=f"Self-corrected failed event ({event.event_type}). Retrying with updated state. Reason: {res.get('reason')}"
                )
                db.add(audit)
                db.commit()
            else:
                event.status = "failed_permanent"
                db.commit()
        except:
            event.status = "failed_permanent"
            db.commit()
            
    finally:
        db.close()
