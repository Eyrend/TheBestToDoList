from sqlalchemy import select, func

from sqlalchemy.ext.asyncio import AsyncSession

from models.todo import ToDoModel
from services.api_service.schemas.todo import ToDoCreate

async def get_all_todos(session: AsyncSession) -> list[ToDoModel]:
    statement = select(ToDoModel).order_by(ToDoModel.position)

    result = await session.scalars(statement)

    return list(result.all())

async def create_todo(
        session: AsyncSession,
        todo_data: ToDoCreate,
) -> ToDoModel:
    statement = select(
        func.coalesce(func.max(ToDoModel.position), -1)
    )

    result = await session.scalar(statement)
    position = result + 1

    todo = ToDoModel(
        title=todo_data.title,
        description=todo_data.description,
        deadline=todo_data.deadline,
        tag=todo_data.tag,
        position=position
    )

    session.add(todo)

    await session.commit()
    await session.refresh(todo)

    return todo
