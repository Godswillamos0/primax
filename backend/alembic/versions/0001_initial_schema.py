"""Initial Primax PostgreSQL schema

Revision ID: 0001_initial
Revises:
Create Date: 2026-12-21
"""
from pathlib import Path
from alembic import op

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    schema_path = Path(__file__).resolve().parents[2] / "schema.sql"
    sql = schema_path.read_text(encoding="utf-8")
    op.execute(sql)


def downgrade() -> None:
    op.execute(
        """
        DROP TABLE IF EXISTS payout_splits CASCADE;
        DROP TABLE IF EXISTS purchases CASCADE;
        DROP TABLE IF EXISTS script_licenses CASCADE;
        DROP TABLE IF EXISTS films CASCADE;
        DROP TABLE IF EXISTS scripts CASCADE;
        DROP TABLE IF EXISTS users CASCADE;
        """
    )
