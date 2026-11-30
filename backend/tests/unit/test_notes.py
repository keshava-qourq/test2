"""POST /notes: AC-013, AC-014.

`client` and `db_session` (tests/conftest.py) share one rolled-back transaction, so a
note the route creates under `auth_client` is visible to `db_session` in the same test.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.models import Note


def _email() -> str:
    return f"notes-{uuid4().hex[:12]}@example.com"


def test_ac013_creating_a_note_opens_an_empty_one(auth_client: TestClient) -> None:
    response = auth_client.post("/notes")

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["title"] == ""
    assert body["content"] == ""
    assert body["id"]
    assert body["createdAt"]
    assert body["updatedAt"]


def test_ac013_requires_a_signed_in_user(client: TestClient) -> None:
    response = client.post("/notes")

    assert response.status_code == 401


def test_ac014_the_created_note_is_owned_by_the_signed_in_user(
    auth_client: TestClient, db_session: Session
) -> None:
    response = auth_client.post("/notes")

    assert response.status_code == 201, response.text
    note_id = response.json()["id"]
    note = db_session.get(Note, note_id)
    assert note is not None

    me = auth_client.get("/auth/me")
    assert me.status_code == 200
    assert note.user_id == me.json()["id"]


def test_ac014_each_signed_in_user_only_creates_their_own_note(
    client: TestClient, db_session: Session
) -> None:
    email_one = _email()
    email_two = _email()
    pw_one = secrets.token_urlsafe(16)
    pw_two = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email_one, password=pw_one, role=USER_ROLE)
    ensure_user(db_session, email=email_two, password=pw_two, role=USER_ROLE)

    tok_one = client.post("/auth/login", json={"email": email_one, "password": pw_one}).json()[
        "token"
    ]
    tok_two = client.post("/auth/login", json={"email": email_two, "password": pw_two}).json()[
        "token"
    ]

    note_one = client.post("/notes", headers={"Authorization": f"Bearer {tok_one}"})
    note_two = client.post("/notes", headers={"Authorization": f"Bearer {tok_two}"})

    assert note_one.status_code == note_two.status_code == 201
    note_one_record = db_session.get(Note, note_one.json()["id"])
    note_two_record = db_session.get(Note, note_two.json()["id"])
    assert note_one_record is not None
    assert note_two_record is not None
    assert note_one_record.user_id != note_two_record.user_id
