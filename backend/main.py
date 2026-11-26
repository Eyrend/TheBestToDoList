from fastapi import FastAPI

from services.api_service.api.endpoints.todo import router as todo_router
from models.todo import ToDoModel
from models.category import CategoryModel

app = FastAPI(title="TheBestToDoLit")

app.include_router(todo_router)
