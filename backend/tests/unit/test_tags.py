"""GET /tags, POST /notes/{id}/tags, DELETE /notes/{id}/tags/{tag_id}: AC-030, AC-031."""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.models import NoteTag, Tag


def _email() -> str:
    return f"tags-{uuid4().hex[:12]}@example.com"


def _token(client: TestClient, db_session: Session) -> str:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    return response.json()["token"]


def test_ac030_adding_a_new_tag_attaches_it_to_the_note(auth_client: TestClient) -> None:
    note = auth_client.post("/notes").json()

    response = auth_client.post(f"/notes/{note['id']}/tags", json={"name": "work"})

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["name"] == "work"
    assert body["id"]


def test_ac030_the_new_tag_is_available_to_apply_to_other_notes(auth_client: TestClient) -> None:
    note = auth_client.post("/notes").json()
    auth_client.post(f"/notes/{note['id']}/tags", json={"name": "ideas"})

    response = auth_client.get("/tags")

    assert response.status_code == 200, response.text
    names = [t["name"] for t in response.json()]
    assert "ideas" in names


def test_ac030_tagging_two_notes_with_the_same_name_reuses_one_tag(
    auth_client: TestClient, db_session: Session
) -> None:
    note_one = auth_client.post("/notes").json()
    note_two = auth_client.post("/notes").json()

    tag_one = auth_client.post(f"/notes/{note_one['id']}/tags", json={"name": "reading"}).json()
    tag_two = auth_client.post(f"/notes/{note_two['id']}/tags", json={"name": "reading"}).json()

    assert tag_one["id"] == tag_two["id"]
    tags = db_session.query(Tag).filter_by(name="reading").all()
    assert len(tags) == 1


def test_ac030_tags_are_scoped_to_the_signed_in_user(
    client: TestClient, db_session: Session
) -> None:
    tok_one = _token(client, db_session)
    tok_two = _token(client, db_session)
    note = client.post("/notes", headers={"Authorization": f"Bearer {tok_one}"}).json()
    client.post(
        f"/notes/{note['id']}/tags",
        json={"name": "private"},
        headers={"Authorization": f"Bearer {tok_one}"},
    )

    response = client.get("/tags", headers={"Authorization": f"Bearer {tok_two}"})

    assert response.status_code == 200, response.text
    assert response.json() == []


def test_ac030_tagging_another_users_note_is_refused_as_not_found(
    client: TestClient, db_session: Session
) -> None:
    tok_one = _token(client, db_session)
    tok_two = _token(client, db_session)
    note = client.post("/notes", headers={"Authorization": f"Bearer {tok_one}"}).json()

    response = client.post(
        f"/notes/{note['id']}/tags",
        json={"name": "hack"},
        headers={"Authorization": f"Bearer {tok_two}"},
    )

    assert response.status_code == 404


def test_ac030_tagging_requires_a_signed_in_user(client: TestClient) -> None:
    response = client.post("/notes/does-not-exist/tags", json={"name": "x"})

    assert response.status_code == 401


def test_ac031_removing_a_tag_detaches_it_from_the_note(
    auth_client: TestClient, db_session: Session
) -> None:
    note = auth_client.post("/notes").json()
    tag = auth_client.post(f"/notes/{note['id']}/tags", json={"name": "chore"}).json()

    response = auth_client.delete(f"/notes/{note['id']}/tags/{tag['id']}")

    assert response.status_code == 204, response.text
    link = db_session.query(NoteTag).filter_by(note_id=note["id"], tag_id=tag["id"]).first()
    assert link is None


def test_ac031_the_tag_remains_attached_to_other_notes(auth_client: TestClient) -> None:
    note_one = auth_client.post("/notes").json()
    note_two = auth_client.post("/notes").json()
    tag = auth_client.post(f"/notes/{note_one['id']}/tags", json={"name": "shared"}).json()
    auth_client.post(f"/notes/{note_two['id']}/tags", json={"name": "shared"})

    auth_client.delete(f"/notes/{note_one['id']}/tags/{tag['id']}")

    response = auth_client.get("/tags")
    names = [t["name"] for t in response.json()]
    assert "shared" in names


def test_ac031_removing_a_tag_not_on_the_note_is_refused(auth_client: TestClient) -> None:
    note = auth_client.post("/notes").json()

    response = auth_client.delete(f"/notes/{note['id']}/tags/{uuid4().hex}")

    assert response.status_code == 404


def test_ac031_removing_a_tag_from_another_users_note_is_refused_as_not_found(
    client: TestClient, db_session: Session
) -> None:
    tok_one = _token(client, db_session)
    tok_two = _token(client, db_session)
    headers_one = {"Authorization": f"Bearer {tok_one}"}
    note = client.post("/notes", headers=headers_one).json()
    tag = client.post(
        f"/notes/{note['id']}/tags", json={"name": "mine"}, headers=headers_one
    ).json()

    response = client.delete(
        f"/notes/{note['id']}/tags/{tag['id']}",
        headers={"Authorization": f"Bearer {tok_two}"},
    )

    assert response.status_code == 404
