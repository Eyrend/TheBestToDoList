from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from services.api_service.api.endpoints.todo import router as todo_router
from services.api_service.api.endpoints.categories import router as categories_router

app = FastAPI(
    title="TheBestToDoList",
    debug=settings.debug,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(todo_router)
app.include_router(categories_router)