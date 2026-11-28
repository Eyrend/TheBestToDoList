from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from models.todo import ToDoModel
from services.api_service.schemas.todo import ToDoCreate, ToDoUpdate

async def get_all_todos(
        session: AsyncSession,
        tag: str | None = None
) -> list[ToDoModel]:
    statement = select(ToDoModel)

    if tag is not None:
        statement = statement.where(ToDoModel.tag == tag)

    statement = statement.order_by(ToDoModel.position)

    result = await session.scalars(statement)


    return list(result.all())

async def create_todo(
        session: AsyncSession,
        todo_data: ToDoCreate,
) -> ToDoModel:
    statement = select(
        # Get the highest position; use -1 if the list is empty so the first task gets position 0.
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

async def get_todo_by_id(
        session: AsyncSession,
        todo_id: int
) -> ToDoModel | None:
    statement = select(ToDoModel).where(todo_id == ToDoModel.id)

    result = await session.scalar(statement)

    return result

async def delete_todo(
        session: AsyncSession,
        todo_id: int
) -> bool:
    statement = select(ToDoModel).where(todo_id == ToDoModel.id)

    todo = await session.scalar(statement)
    if todo is None:
        return False

    await session.delete(todo)
    await session.commit()

    return True

async def update_todo(
        session: AsyncSession,
        todo_id: int,
        todo_data: ToDoUpdate
) -> ToDoModel | None:
    todo = await get_todo_by_id(session, todo_id)

    if todo is None:
        return None

    update_data = todo_data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(todo, key, value)

    await session.commit()
    await session.refresh(todo)

    return todo

async def update_todo_order(
        session: AsyncSession,
        task_ids: list[int]
) -> None:
    statement = select(ToDoModel)

    result = await session.scalars(statement)

    todos = list(result.all())
    existing_ids = [todo.id for todo in todos]
    # If there is a difference within list and set of the same array, it means somehow there was sent duplicates
    if len(task_ids) != len(set(task_ids)):
        await session.rollback()
        raise ValueError("Invalid task IDs")

    if set(existing_ids) != set(task_ids):
        await session.rollback()
        raise ValueError("Invalid task IDs")

    todos_by_id = {todo.id: todo for todo in todos}

    for position, todo_id in enumerate(task_ids):
        setattr(todos_by_id[todo_id], "position", position)

    try:
        await session.commit()
    except Exception:
        await session.rollback()
        raise