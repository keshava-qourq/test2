"""POST /notes: AC-013, AC-014. GET /notes and GET /notes/{id}: AC-009, AC-010.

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


def _signed_in(client: TestClient, db_session: Session) -> str:
    """Creates a fresh user, signs them in, and returns their bearer token."""
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    return response.json()["token"]


def test_ac009_lists_only_notes_belonging_to_the_signed_in_user(
    client: TestClient, db_session: Session
) -> None:
    tok_one = _signed_in(client, db_session)
    tok_two = _signed_in(client, db_session)

    created_one = client.post("/notes", headers={"Authorization": f"Bearer {tok_one}"})
    assert created_one.status_code == 201, created_one.text
    created_two = client.post("/notes", headers={"Authorization": f"Bearer {tok_two}"})
    assert created_two.status_code == 201, created_two.text

    listing_one = client.get("/notes", headers={"Authorization": f"Bearer {tok_one}"})
    assert listing_one.status_code == 200, listing_one.text
    ids_one = [note["id"] for note in listing_one.json()]
    assert created_one.json()["id"] in ids_one
    assert created_two.json()["id"] not in ids_one


def test_ac009_an_account_with_no_notes_sees_an_empty_list(auth_client: TestClient) -> None:
    response = auth_client.get("/notes")

    assert response.status_code == 200, response.text
    assert response.json() == []


def test_ac010_fetching_another_users_note_is_refused_as_not_found(
    client: TestClient, db_session: Session
) -> None:
    tok_owner = _signed_in(client, db_session)
    tok_other = _signed_in(client, db_session)

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_owner}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    response = client.get(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_other}"})

    assert response.status_code == 404, response.text


def test_ac010_fetching_a_note_that_does_not_exist_is_also_not_found(
    auth_client: TestClient,
) -> None:
    response = auth_client.get(f"/notes/{uuid4()}")

    assert response.status_code == 404, response.text


def test_ac010_the_owner_can_fetch_their_own_note(auth_client: TestClient) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    response = auth_client.get(f"/notes/{note_id}")

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["id"] == note_id
    assert body["title"] == ""
    assert body["content"] == ""


def test_ac009_a_tag_filter_matches_no_note_until_notes_can_carry_tags(
    auth_client: TestClient,
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text

    response = auth_client.get("/notes", params={"tag": "work"})

    assert response.status_code == 200, response.text
    assert response.json() == []


def test_ac009_a_keyword_search_matches_by_title_or_content(
    auth_client: TestClient, db_session: Session
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    note = db_session.get(Note, note_id)
    assert note is not None
    note.title = "Shopping list"
    note.content = "Buy milk"
    db_session.flush()

    response = auth_client.get("/notes", params={"q": "shopping"})

    assert response.status_code == 200, response.text
    ids = [n["id"] for n in response.json()]
    assert note_id in ids

    miss = auth_client.get("/notes", params={"q": "no-such-keyword"})
    assert miss.status_code == 200, miss.text
    assert note_id not in [n["id"] for n in miss.json()]
