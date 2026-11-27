from fastapi import FastAPI

from services.api_service.api.endpoints.todo import router as todo_router
from services.api_service.api.endpoints.categories import router as categories_router
from models.todo import ToDoModel
from models.category import CategoryModel

app = FastAPI(title="TheBestToDoLit")

app.include_router(todo_router)
app.include_router(categories_router)
