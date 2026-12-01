"""Tags: list the signed-in user's tags, and create/attach/remove them on a note.

AC-030: adding a tag of the user's own naming to a note creates it (if new to that
user) and attaches it, and it becomes available to apply to their other notes.
AC-031: removing a tag from a note detaches it from that note only.
"""

from datetime import UTC, datetime
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import NOTE_NOT_FOUND, TAG_NOT_FOUND
from app.models import Note, NoteTag, Tag, User
from app.schemas import TagCreateRequest, TagResponse

router = APIRouter(tags=["Tags"])


def _owned_note(session: Session, note_id: str, user: User) -> Note:
    note = session.scalars(
        select(Note).where(Note.id == note_id, Note.user_id == str(user.id))
    ).first()
    if note is None:
        raise NOTE_NOT_FOUND()
    return note


@router.get(
    "/tags",
    response_model=list[TagResponse],
)
def list_tags(
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> list[TagResponse]:
    """AC-030: the signed-in user's own tags, available to apply to any of their notes."""
    tags = session.scalars(select(Tag).where(Tag.user_id == str(user.id)).order_by(Tag.name)).all()
    return [TagResponse(id=tag.id, name=tag.name) for tag in tags]


@router.post(
    "/notes/{id}/tags",
    response_model=TagResponse,
    status_code=status.HTTP_201_CREATED,
    responses={status.HTTP_404_NOT_FOUND: NOTE_NOT_FOUND.response()},
)
def create_note_tag(
    id: str,
    body: TagCreateRequest,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> TagResponse:
    """AC-030: creates the tag if the signed-in user does not already have one of that
    name, then attaches it to the note."""
    note = _owned_note(session, id, user)
    name = body.name.strip()
    tag = session.scalars(select(Tag).where(Tag.user_id == str(user.id), Tag.name == name)).first()
    now = datetime.now(UTC)
    if tag is None:
        tag = Tag(id=str(uuid4()), user_id=str(user.id), name=name, created_at=now)
        session.add(tag)
        session.flush()

    existing_link = session.scalars(
        select(NoteTag).where(NoteTag.note_id == note.id, NoteTag.tag_id == tag.id)
    ).first()
    if existing_link is None:
        session.add(NoteTag(note_id=note.id, tag_id=tag.id, created_at=now))

    session.commit()
    return TagResponse(id=tag.id, name=tag.name)


@router.delete(
    "/notes/{id}/tags/{tag_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={
        status.HTTP_404_NOT_FOUND: NOTE_NOT_FOUND.response(),
        TAG_NOT_FOUND.status_code: TAG_NOT_FOUND.response(),
    },
)
def delete_note_tag(
    id: str,
    tag_id: str,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> None:
    """AC-031: detaches the tag from this note; the tag itself, and its attachment to
    any other note, is untouched."""
    note = _owned_note(session, id, user)
    link = session.scalars(
        select(NoteTag).where(NoteTag.note_id == note.id, NoteTag.tag_id == tag_id)
    ).first()
    if link is None:
        raise TAG_NOT_FOUND()
    session.delete(link)
    session.commit()
