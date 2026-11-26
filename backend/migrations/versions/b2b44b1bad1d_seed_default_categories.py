"""seed default categories

Revision ID: b2b44b1bad1d
Revises: 7d40bf4d6dc3
Create Date: 2026-11-25 22:13:37.700550

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa



revision = "b2b44b1bad1d"
down_revision = "7d40bf4d6dc3"
branch_labels = None
depends_on = None

def upgrade() -> None:
    categories = sa.table(
        "categories",
        sa.column("id", sa.String()),
        sa.column("name", sa.String()),
        sa.column("color", sa.String()),
    )

    op.bulk_insert(
        categories,
        [
            {"id": "study", "name": "Учёба", "color": "blue"},
            {"id": "work", "name": "Работа", "color": "peach"},
            {"id": "personal", "name": "Личное", "color": "sage"},
        ],
    )


def downgrade() -> None:
    op.execute(
        sa.text(
            "DELETE FROM categories "
            "WHERE id IN ('study', 'work', 'personal')"
        )
    )