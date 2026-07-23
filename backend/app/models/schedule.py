from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class ScheduleRequest(BaseModel):
    tasks: str

class EditScheduleRequest(BaseModel):
    instruction: str
    current_schedule: List[Dict[str, Any]] = []
    selected_date: str

class ChatMessage(BaseModel):
    role: str
    content: str
    timestamp: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    selected_date: str
    current_schedule: List[Dict[str, Any]] = []
    chat_history: List[ChatMessage] = []
    planner_memory: Dict[str, Any] = {}


