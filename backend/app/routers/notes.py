"""Notes: create a new empty note for the signed-in user.

AC-013 / AC-014: creating a note takes no input of its own (it opens empty, ready for a
title and content to be typed in); the request carries nothing but the signed-in user's
identity, taken from the bearer token (app/auth.py's current_user), never from the body.
A created note is committed straight away, so it appears in the owner's notes list
(AC-014) as soon as it is saved.
"""

from datetime import UTC, datetime
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth import current_user
from app.database import get_db
from app.models import Note, User
from app.schemas import NoteResponse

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
