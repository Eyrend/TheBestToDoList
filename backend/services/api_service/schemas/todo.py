from datetime import datetime
from pydantic import BaseModel, ConfigDict

class ToDoRead(BaseModel):
    id: int
    title: str
    description: str | None
    deadline: datetime | None
    is_completed: bool
    tag: str
    position: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ToDoCreate(BaseModel):
    title: str
    description: str | None = None
    deadline: datetime | None = None
    tag: str

    model_config = ConfigDict(extra='forbid')

class ToDoUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    deadline: datetime | None = None
    tag: str | None = None
    is_completed: bool | None = None

    model_config = ConfigDict(extra="forbid")