from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from services.api_service.dependencies.database import get_session
from repository.todo import get_all_todos, create_todo
from services.api_service.schemas.todo import ToDoRead, ToDoCreate

router = APIRouter()

@router.get("/todos", response_model=list[ToDoRead])
async def get_todos(session: AsyncSession = Depends(get_session)) -> list[ToDoRead]:

    result = await get_all_todos(session)

    return result

@router.post("/todos", response_model=ToDoRead, status_code=status.HTTP_201_CREATED)
async def create_todo_endpoint(
    todo_data: ToDoCreate,
    session: AsyncSession = Depends(get_session)
) -> ToDoRead:
    todo = await create_todo(session, todo_data)

    return todo