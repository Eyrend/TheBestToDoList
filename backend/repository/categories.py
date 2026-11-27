from sqlalchemy import select, func

from sqlalchemy.ext.asyncio import AsyncSession

from models.category import CategoryModel
from services.api_service.schemas.category import CategoryRead


async def get_all_categories(
        session: AsyncSession
) -> list[CategoryModel]:
    statement = select(CategoryModel)

    result = await session.scalars(statement)

    return list(result.all())