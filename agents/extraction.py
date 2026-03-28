from google import genai
from event_bus import bus, EventTypes
from pydantic import BaseModel, Field
import re

class TaskExtraction(BaseModel):
    task: str = Field(description="The action item")
    owner: str = Field(default=None, description="The assigned person, if any")
    deadline: str = Field(default=None, description="The deadline, if any, or relative like 'tomorrow'")
    priority: str = Field(default="normal")
    confidence: float = Field(default=1.0)

class MeetingResult(BaseModel):
    tasks: list[TaskExtraction]


def _fallback_extract_tasks(transcript: str) -> list[TaskExtraction]:
    """
    Lightweight extraction fallback when external LLM call is unavailable.
    Splits transcript into sentence-like chunks and infers owner/deadline/priority.
    """
    chunks = [c.strip(" -\n\t") for c in re.split(r"[\n\.]+", transcript) if c and c.strip()]
    tasks: list[TaskExtraction] = []

    for chunk in chunks:
        if len(chunk) < 8:
            continue

        owner_match = re.match(r"^([A-Z][a-zA-Z]+)\s+(will|to)\s+", chunk)
        owner = owner_match.group(1) if owner_match else None

        iso_deadline_match = re.search(r"\b(20\d{2}-\d{2}-\d{2})\b", chunk)
        relative_deadline_match = re.search(r"\b(tomorrow|today|next week)\b", chunk, flags=re.IGNORECASE)
        deadline = None
        if iso_deadline_match:
            deadline = iso_deadline_match.group(1)
        elif relative_deadline_match:
            deadline = relative_deadline_match.group(1).lower()

        lowered = chunk.lower()
        priority = "high" if any(k in lowered for k in ["high priority", "urgent", "critical"]) else "normal"

        tasks.append(
            TaskExtraction(
                task=chunk,
                owner=owner or "Unassigned",
                deadline=deadline,
                priority=priority,
                confidence=0.65,
            )
        )

    return tasks

async def handle_transcript(data: dict):
    transcript = data.get("transcript")
    if not transcript: return
    
    client = genai.Client()
    prompt = f"Extract all action items, owners, priorities, and deadlines from this meeting transcript. Return ONLY valid JSON.\n\nTranscript:\n{transcript}"
    
    try:
        response = client.models.generate_content(
            model='gemini-2.0-flash',
            contents=prompt,
            config={
                'response_mime_type': 'application/json',
                'response_schema': MeetingResult,
                'temperature': 0.1
            }
        )
        result = MeetingResult.model_validate_json(response.text)
        
        # Emit each individual task downstream
        for task in result.tasks:
            await bus.publish(EventTypes.TASK_EXTRACTED, {
                "raw_task": task.model_dump()
            })
            
    except Exception as e:
        print(f"Extraction Agent failed: {e}. Falling back to local extractor.")
        fallback_tasks = _fallback_extract_tasks(transcript)
        for task in fallback_tasks:
            await bus.publish(EventTypes.TASK_EXTRACTED, {
                "raw_task": task.model_dump()
            })
