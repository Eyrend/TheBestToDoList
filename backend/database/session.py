from sqlalchemy.ext.asyncio import async_sessionmaker, AsyncSession
from database.connection import engine


session_factory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False
)

