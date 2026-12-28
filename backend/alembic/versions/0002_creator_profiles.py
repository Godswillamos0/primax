"""Creator profile details

Revision ID: 0002_creator_profiles
Revises: 0001_initial
Create Date: 2026-12-28
"""
from alembic import op

revision = "0002_creator_profiles"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # IF NOT EXISTS: the API also creates missing tables when it starts.
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS creator_profiles (
            user_id          UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            location         TEXT NOT NULL DEFAULT '',
            website          TEXT NOT NULL DEFAULT '',
            x_handle         TEXT NOT NULL DEFAULT '',
            instagram_handle TEXT NOT NULL DEFAULT '',
            specialties      TEXT[] NOT NULL DEFAULT '{}'
        );
        """
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS creator_profiles;")
