
from typing import Literal, Self

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


CategoryColor = Literal["sage", "blue", "peach", "lilac", "rose", "yellow"]


class CategoryRead(BaseModel):
    id: str
    name: str
    color: str

    model_config = ConfigDict(from_attributes=True)


class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    color: CategoryColor

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Name cannot be empty")
        return value.strip()

    model_config = ConfigDict(extra="forbid")


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=50)
    color: CategoryColor | None = None

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: str) -> str:
        if value is None:
            raise ValueError("Name cannot be null")

        if not isinstance(value, str):
            raise ValueError("Name must be string")

        if not value.strip():
            raise ValueError("Name cannot be empty")

        return value.strip()

    @field_validator("color", mode="before")
    @classmethod
    def validate_color(cls, value: str) -> str:
        if value is None:
            raise ValueError("Color cannot be null")
        return value

    @model_validator(mode="after")
    def is_empty(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("List of changes is empty")
        return self

    model_config = ConfigDict(extra="forbid")
