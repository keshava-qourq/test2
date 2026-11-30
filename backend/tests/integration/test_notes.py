"""US-006: Create a note.

Covers POST /notes: a signed-in user can create a new empty note ready to be filled in
(AC-013), and once its content is saved it appears in the user's notes list, never in
another user's list (AC-014).
"""

from fastapi.testclient import TestClient


def test_tc001_create_a_new_empty_note_for_a_signed_in_user(auth_client: TestClient) -> None:
    response = auth_client.post("/notes")

    assert response.status_code == 201, response.text
    body = response.json()
    assert isinstance(body.get("id"), str) and body["id"]
    assert body["title"] == ""
    assert body["content"] == ""
    assert body.get("createdAt")
    assert body.get("updatedAt")

    # Owned by the signed-in user: it shows up in that user's own notes list.
    listing = auth_client.get("/notes")
    assert listing.status_code == 200, listing.text
    ids = [note["id"] for note in listing.json()]
    assert body["id"] in ids


def test_tc002_cannot_create_a_note_without_being_signed_in(client: TestClient) -> None:
    response = client.post("/notes")

    assert response.status_code == 401, response.text


def test_tc004_saved_note_with_content_appears_in_the_notes_list(auth_client: TestClient) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    patched = auth_client.patch(
        f"/notes/{note_id}",
        json={"title": "Shopping list", "content": "Buy milk, eggs, and bread"},
    )

    assert patched.status_code == 200, patched.text
    patched_body = patched.json()
    assert patched_body["title"] == "Shopping list"
    assert patched_body["content"] == "Buy milk, eggs, and bread"
    assert patched_body["updatedAt"] != created.json()["updatedAt"]

    listing = auth_client.get("/notes")
    assert listing.status_code == 200, listing.text
    matches = [note for note in listing.json() if note["id"] == note_id]
    assert len(matches) == 1
    assert matches[0]["title"] == "Shopping list"
    assert matches[0].get("updatedAt")


def test_tc005_cannot_save_content_into_another_users_note(client: TestClient) -> None:
    pw_a = "Secur3P@ssw0rd!A"
    pw_b = "Secur3P@ssw0rd!B"
    register_a = client.post(
        "/auth/register", json={"email": "note-owner-a@example.com", "password": pw_a}
    )
    assert register_a.status_code == 200, register_a.text
    tok_a = register_a.json()["token"]

    register_b = client.post(
        "/auth/register", json={"email": "note-owner-b@example.com", "password": pw_b}
    )
    assert register_b.status_code == 200, register_b.text
    tok_b = register_b.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_a}"})
    assert created.status_code == 201, created.text
    note_a_id = created.json()["id"]

    patched = client.patch(
        f"/notes/{note_a_id}",
        json={"title": "Secret note", "content": "Private thoughts"},
        headers={"Authorization": f"Bearer {tok_b}"},
    )

    assert patched.status_code == 404, patched.text

    listing = client.get("/notes", headers={"Authorization": f"Bearer {tok_b}"})
    assert listing.status_code == 200, listing.text
    ids = [note["id"] for note in listing.json()]
    assert note_a_id not in ids
