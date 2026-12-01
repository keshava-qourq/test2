"""Pydantic request and response models.

One pair per entity in the approved data model, plus the placeholder every
generated route returns until it has been implemented. Every model is an ApiModel,
so its JSON uses camelCase names (app/api_model.py).
"""

from datetime import datetime
from typing import Literal

from app.api_model import ApiModel


class StubResponse(ApiModel):
    """What a generated route returns until someone implements it.

    A stub that returns a typed body rather than raising keeps the service
    startable and its OpenAPI document complete, so the frontend can be built
    against the agreed shape while the handlers are still being written.
    """

    endpoint: str
    status: str = "not_implemented"
    detail: str = "Scaffolded from the approved API spec; no behaviour yet."


class UserCreate(ApiModel):
    email: str
    role: str


class UserRead(ApiModel):
    id: str
    email: str
    role: str


class RegisterRequest(ApiModel):
    email: str
    password: str


class RegisterResponse(ApiModel):
    # "token", not "access_token": matches `LoginResponse.token` (app/auth.py), since
    # registering signs the new account in the same way logging in does.
    token: str


class NoteResponse(ApiModel):
    """AC-013: an empty note, ready for its title and content to be typed in."""

    id: str
    title: str
    content: str
    created_at: datetime
    updated_at: datetime


class NoteUpdateRequest(ApiModel):
    """AC-015: auto-save sends only what changed; either field may be left out."""

    title: str | None = None
    content: str | None = None


class NoteSaveResponse(ApiModel):
    """AC-016/AC-017/AC-018: what PATCH /notes/{id} (auto-save) returns -- the saved
    title/content and last-edited time, plus the save state so the interface can show
    that the save has completed."""

    id: str
    title: str
    content: str
    created_at: datetime
    updated_at: datetime
    save_state: Literal["saved"] = "saved"


class NoteListItem(ApiModel):
    """AC-009: one row of the signed-in user's notes list -- its title and when it was
    last edited, never its content."""

    id: str
    title: str
    updated_at: datetime


class TagResponse(ApiModel):
    """AC-030: a tag of the signed-in user's own naming, available to apply to any of
    their notes."""

    id: str
    name: str


class TagCreateRequest(ApiModel):
    """AC-030: adding a tag to a note by name; a tag of that name is created for the
    signed-in user if they do not already have one, then attached to the note."""

    name: str
