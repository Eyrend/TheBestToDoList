from fastapi import Depends, APIRouter
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from dependencies.database import get_session

router = APIRouter()

@router.get("/check/db")
async def check_db(
    session: AsyncSession = Depends(get_session)
):
    result = await session.execute(text("SELECT 1"))

    return {"database": result.scalar_one()}