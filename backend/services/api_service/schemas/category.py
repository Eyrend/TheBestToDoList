from pydantic import BaseModel, ConfigDict, field_validator, model_validator
from typing import Literal, Self
class CategoryRead(BaseModel):
    id: str 
    name: str
    color: str

    model_config = ConfigDict(from_attributes=True)

class CategoryCreate(BaseModel):
    name: str
    color: Literal["sage", "blue", "peach", "lilac", "rose", "yellow"]

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Name cannot be empty")

        return value.strip()

class CategoryUpdate(BaseModel):
    name: str | None = None
    color: Literal["sage", "blue", "peach", "lilac", "rose", "yellow"] | None = None    

    @field_validator("name", mode='before')
    @classmethod
    def validate_name(cls, value: str) -> str:
        if value is None:
            raise ValueError("Name cannot be null")

        if not isinstance(value, str):
            raise ValueError("Name must be string")
        
        if not value.strip():
            raise ValueError("Name cannot be empty")

        return value.strip()

    @model_validator(mode='after')
    def is_empty(self) -> Self:
        if len(self.model_fields_set) == 0:
            raise ValueError("List of changes is empty")
        return self