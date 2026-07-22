from pydantic import BaseModel

class ScheduleRequest(BaseModel):
    tasks: str
