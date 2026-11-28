from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import func, Index, CheckConstraint, text
from database.base import Base

class CategoryModel(Base):
    __tablename__ = 'categories'

    id: Mapped[str] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(nullable=False)
    color: Mapped[str] = mapped_column(nullable=False)

    __table_args__ = (
        Index(
            "uq_categories_name",
            text("lower(TRIM(BOTH FROM name))"),
            unique=True
        ),
        CheckConstraint(
            "color IN ('sage', 'blue', 'peach', 'lilac', 'rose', 'yellow')",
            name="ck_categories_color"))
