from pydantic import BaseModel, ConfigDict

class CategoryRead(BaseModel):
    id: str 
    name: str
    color: str

    model_config = ConfigDict(from_attributes=True)
    