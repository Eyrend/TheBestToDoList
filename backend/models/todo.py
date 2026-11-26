
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column

from database.base import Base


class ToDoModel(Base):
    __tablename__ = "todos"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(nullable=False)

    description: Mapped[str | None] = mapped_column(
        nullable=True,
        default=None
    )

    deadline: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        default=None
    )

    is_completed: Mapped[bool] = mapped_column(
        default=False,
        nullable=False
    )

    tag: Mapped[str] = mapped_column(
        ForeignKey("categories.id"),
        nullable=False
    )

    position: Mapped[int] = mapped_column(nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )
