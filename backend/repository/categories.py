from sqlalchemy import select, func, exists

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from uuid import uuid4

from models.category import CategoryModel
from services.api_service.schemas.category import CategoryCreate, CategoryUpdate
from models.todo import ToDoModel

async def get_all_categories(
        session: AsyncSession
) -> list[CategoryModel]:
    statement = select(CategoryModel)

    result = await session.scalars(statement)

    return list(result.all())

async def get_category(
        session: AsyncSession,
        category_id: str
) -> CategoryModel | None:
    statement = select(CategoryModel).where(CategoryModel.id == category_id)

    result = await session.scalar(statement)

    return result

async def create_category(
        session: AsyncSession,
        category_data: CategoryCreate
) -> CategoryModel:
    statement = select(CategoryModel).where(category_data.name.strip().lower() ==
                                            func.lower(func.trim(CategoryModel.name)))

    result = await session.scalar(statement)


    # If select-query to DB returns something it means category that user would like to create already exists
    if result is not None:
        raise ValueError("Such category already exists")

    category = CategoryModel(
        id = str(uuid4()),
        name = category_data.name,
        color = category_data.color
    )

    try:
        session.add(category)
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise ValueError("Such category already exists")

    await session.refresh(category)

    return category

async def update_category(
        session: AsyncSession,
        category_id: str,
        category_data: CategoryUpdate
) -> CategoryModel | None:
    category = await get_category(session, category_id)

    # If get_category returns None there is no such category, so we stop our function
    if category is None:
        return None

    # Get only fields explicitly provided by the client
    update_data = category_data.model_dump(exclude_unset=True)

    # Check if a name is needed to be changed and cheking for corretness of the insert value
    if category_data.name is not None:
        statement = select(CategoryModel).where(category_data.name.strip().lower() == func.lower(func.trim(CategoryModel.name)),
                                            category_id != CategoryModel.id)
        result = await session.scalar(statement)
        if result is not None:
                await session.rollback()
                raise ValueError("Such category already exists")

    # Updating data in the category
    for key, value in update_data.items():
        setattr(category, key, value)

    try:
        await session.commit()
        await session.refresh(category)
    except IntegrityError:
        await session.rollback()
        raise ValueError("Such category already exists")

    return category

async def delete_category(
        session: AsyncSession,
        category_id: str
) -> bool:
    category = await get_category(session, category_id)

    if category is None:
        return False

    statement = select(exists().where(ToDoModel.tag == category_id))

    result = await session.scalar(statement)

    if result:
        raise ValueError("Category is used by existing tasks")

    try:
        await session.delete(category)
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise ValueError("Category is used by existing tasks")

    return True