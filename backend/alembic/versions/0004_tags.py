"""Tags and note_tags tables.

AC-030: a tag belongs to one user and is unique by name for that user. AC-031:
note_tags is the attachment of a tag to a note; removing a row detaches the tag from
that note only.

Revision ID: 0004
Revises: 0003
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "tags",
        sa.Column("id", sa.String(36), primary_key=True, nullable=False),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "name", name="uq_tags_user_id_name"),
    )
    op.create_table(
        "note_tags",
        sa.Column(
            "note_id", sa.String(36), sa.ForeignKey("notes.id"), primary_key=True, nullable=False
        ),
        sa.Column(
            "tag_id", sa.String(36), sa.ForeignKey("tags.id"), primary_key=True, nullable=False
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("note_tags")
    op.drop_table("tags")
