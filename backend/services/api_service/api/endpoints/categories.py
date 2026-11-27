from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from services.api_service.dependencies.database import get_session
from repository.categories import get_all_categories
from services.api_service.schemas.category import CategoryRead

router = APIRouter()

@router.get("/categories", response_model=list[CategoryRead])
async def get_categories(
    session: AsyncSession = Depends(get_session),
):
    result = await get_all_categories(session)

    return result
