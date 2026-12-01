"""Notes: create, list and fetch the signed-in user's own notes.

AC-013 / AC-014: creating a note takes no input of its own (it opens empty, ready for a
title and content to be typed in); the request carries nothing but the signed-in user's
identity, taken from the bearer token (app/auth.py's current_user), never from the body.
A created note is committed straight away, so it appears in the owner's notes list
(AC-014) as soon as it is saved.

AC-009 / AC-010 / NFR-005: the list and single-note lookups below are scoped strictly to
the signed-in user's own notes. A note belonging to another user is answered exactly like
a note that does not exist -- 404, via NOTE_NOT_FOUND -- so a direct reference never
confirms that someone else's note exists.
"""

from datetime import UTC, datetime
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.errors import NOTE_NOT_FOUND
from app.models import Note, NoteTag, Tag, User
from app.schemas import NoteListItem, NoteResponse, NoteSaveResponse, NoteUpdateRequest

router = APIRouter(prefix="/notes", tags=["Notes"])


@router.post(
    "",
    response_model=NoteResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_note(
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> NoteResponse:
    now = datetime.now(UTC)
    note = Note(
        id=str(uuid4()),
        user_id=str(user.id),
        title="",
        content="",
        created_at=now,
        updated_at=now,
    )
    session.add(note)
    session.commit()
    return NoteResponse(
        id=note.id,
        title=note.title,
        content=note.content,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )


@router.get(
    "",
    response_model=list[NoteListItem],
)
def list_notes(
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
    q: Annotated[str | None, Query(description="Keyword full-text search")] = None,
    tag: Annotated[str | None, Query(description="Filter by tag")] = None,
) -> list[NoteListItem]:
    # AC-009 / NFR-005: strictly the signed-in user's own notes, never another user's.
    query = select(Note).where(Note.user_id == str(user.id))
    if q:
        keyword = f"%{q}%"
        query = query.where(or_(Note.title.ilike(keyword), Note.content.ilike(keyword)))
    if tag:
        # AC-032: only the signed-in user's own notes carrying that exact tag name.
        # A tag name no note of theirs carries (including one that does not exist)
        # simply matches nothing, never another user's note.
        query = query.where(
            Note.id.in_(
                select(NoteTag.note_id)
                .join(Tag, Tag.id == NoteTag.tag_id)
                .where(Tag.user_id == str(user.id), Tag.name == tag)
            )
        )
    notes = session.scalars(query.order_by(Note.updated_at.desc())).all()
    return [
        NoteListItem(id=note.id, title=note.title, updated_at=note.updated_at) for note in notes
    ]


@router.get(
    "/{id}",
    response_model=NoteResponse,
    responses={status.HTTP_404_NOT_FOUND: NOTE_NOT_FOUND.response()},
)
def get_note(
    id: str,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> NoteResponse:
    # AC-010 / NFR-005: a note owned by someone else is answered exactly like a note
    # that does not exist, so a direct reference never confirms it exists.
    note = session.scalars(select(Note).where(Note.id == id, Note.user_id == str(user.id))).first()
    if note is None:
        raise NOTE_NOT_FOUND()
    return NoteResponse(
        id=note.id,
        title=note.title,
        content=note.content,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )


@router.delete(
    "/{id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={status.HTTP_404_NOT_FOUND: NOTE_NOT_FOUND.response()},
)
def delete_note(
    id: str,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> None:
    """AC-019 / AC-020: removes one of the signed-in user's own notes; a note owned by
    someone else is answered exactly like a note that does not exist, matching
    GET /notes/{id}."""
    note = session.scalars(select(Note).where(Note.id == id, Note.user_id == str(user.id))).first()
    if note is None:
        raise NOTE_NOT_FOUND()
    session.delete(note)
    session.commit()


@router.patch(
    "/{id}",
    response_model=NoteSaveResponse,
    responses={status.HTTP_404_NOT_FOUND: NOTE_NOT_FOUND.response()},
)
def update_note(
    id: str,
    body: NoteUpdateRequest,
    user: Annotated[User, Depends(current_user)],
    session: Annotated[Session, Depends(get_db)],
) -> NoteSaveResponse:
    """AC-015/AC-016/AC-017: auto-save updates whichever of title/content was sent and
    stamps the last-edited time; AC-018: the response's saveState tells the caller the
    save has completed, so the interface can show it."""
    # AC-015 / NFR-005: a note owned by someone else is answered exactly like a note
    # that does not exist, matching GET /notes/{id}.
    note = session.scalars(select(Note).where(Note.id == id, Note.user_id == str(user.id))).first()
    if note is None:
        raise NOTE_NOT_FOUND()

    if body.title is not None:
        note.title = body.title
    if body.content is not None:
        note.content = body.content
    note.updated_at = datetime.now(UTC)
    session.commit()

    return NoteSaveResponse(
        id=note.id,
        title=note.title,
        content=note.content,
        created_at=note.created_at,
        updated_at=note.updated_at,
        save_state="saved",
    )
