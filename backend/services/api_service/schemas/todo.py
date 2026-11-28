
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, field_validator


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
    title: Annotated[str, Field(min_length=1, max_length=200)]
    description: Annotated[str | None, Field(max_length=5000)] = None
    deadline: datetime | None = None
    tag: Annotated[str, Field(min_length=1, max_length=36)]

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Title cannot be empty")
        return value.strip()

    model_config = ConfigDict(extra="forbid")


class ToDoUpdate(BaseModel):
    title: Annotated[str, Field(default=None, min_length=1, max_length=200)]
    description: Annotated[str | None, Field(max_length=5000)] = None
    deadline: datetime | None = None
    tag: Annotated[str, Field(default=None, min_length=1, max_length=36)]
    is_completed: bool = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Title cannot be empty")
        return value.strip()

    model_config = ConfigDict(extra="forbid")


class ToDoOrder(BaseModel):
    task_ids: list[int] = Field(max_length=500)

    model_config = ConfigDict(extra="forbid")
