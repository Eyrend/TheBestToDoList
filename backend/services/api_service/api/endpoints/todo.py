from fastapi import APIRouter, Depends, status, HTTPException

from sqlalchemy.ext.asyncio import AsyncSession

from services.api_service.dependencies.database import get_session
from repository.todo import get_all_todos, create_todo, get_todo_by_id, delete_todo, update_todo, update_todo_order
from services.api_service.schemas.todo import ToDoRead, ToDoCreate, ToDoUpdate, ToDoOrder

router = APIRouter()

@router.get("/todos", response_model=list[ToDoRead])
async def get_todos(
    session: AsyncSession = Depends(get_session),
    tag: str | None = None
) -> list[ToDoRead]:

    result = await get_all_todos(session, tag)

    return result

@router.post("/todos", response_model=ToDoRead, status_code=status.HTTP_201_CREATED)
async def create_todo_endpoint(
    todo_data: ToDoCreate,
    session: AsyncSession = Depends(get_session)
) -> ToDoRead:
    todo = await create_todo(session, todo_data)

    return todo

@router.get("/todos/{todo_id}", response_model=ToDoRead)
async def get_todo_endpoint(
    todo_id: int,
    session: AsyncSession = Depends(get_session)
) -> ToDoRead:
    todo = await get_todo_by_id(session, todo_id)

    if todo is None:
        raise HTTPException(
            status_code=404,
            detail="ToDo not found"
        )

    return todo

@router.delete("/todos/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category_endpoint(
    todo_id: int,
    session: AsyncSession = Depends(get_session)
) -> None:
    delete_query = await delete_todo(session, todo_id)

    if not delete_query:
        raise HTTPException(
            status_code=404,
            detail="ToDo not found"
        )

@router.patch("/todos/{todo_id}", response_model=ToDoRead)
async def update_todo_endpoint(
    todo_id: int,
    todo_data: ToDoUpdate,
    session: AsyncSession = Depends(get_session),
) -> ToDoRead:
    update_query = await update_todo(session, todo_id, todo_data)

    if update_query is None:
        raise HTTPException(
            status_code=404,
            detail="Not found"
        )

    return update_query

@router.put("/todos/order", response_model=ToDoOrder)
async def update_order_endpoint(
    order_data: ToDoOrder,
    session: AsyncSession = Depends(get_session)
) -> ToDoOrder:
    try:
        await update_todo_order(session, order_data.task_ids)
    except ValueError:
        raise HTTPException(
            status_code=422,
            detail="Invalid tasks IDs"
        )

    return order_data