from fastapi import APIRouter, Depends, status, HTTPException

from sqlalchemy.ext.asyncio import AsyncSession

from services.api_service.dependencies.database import get_session
from repository.categories import get_all_categories, create_category, update_category, delete_category
from services.api_service.schemas.category import CategoryRead, CategoryCreate, CategoryUpdate

router = APIRouter()

@router.get("/categories", response_model=list[CategoryRead])
async def get_categories(
    session: AsyncSession = Depends(get_session)
) -> list[CategoryRead]:
    result = await get_all_categories(session)

    return result

@router.post("/categories", response_model=CategoryRead, status_code=status.HTTP_201_CREATED)
async def create_category_endpoint(
    category_data: CategoryCreate,
    session: AsyncSession = Depends(get_session)
) -> CategoryRead:
    try:
        category = await create_category(session, category_data)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not create a category. Such category already exists"
        )

    return category

@router.patch("/categories/{category_id}", response_model=CategoryRead)
async def update_category_endpoint(
    category_id: str,
    category_data: CategoryUpdate,
    session: AsyncSession = Depends(get_session)
) -> CategoryRead:
    try:
        update_query = await update_category(session, category_id, category_data)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not update a category. Category name already exists"
        )

    if update_query is None:
        raise HTTPException(
            status_code=404,
            detail="Not found"
        )

    return update_query

@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category_endpoint(
    category_id: str,
    session: AsyncSession = Depends(get_session)
) -> None:
    try:
        delete_query = await delete_category(session, category_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Category is used by existing tasks"
        )

    if not delete_query:
        raise HTTPException(
            status_code=404,
            detail="Category not found"
        )