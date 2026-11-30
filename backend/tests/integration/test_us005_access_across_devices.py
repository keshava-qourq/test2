"""US-005: Access my notes across devices.

Covers GET /notes and GET /notes/{id} when a signed-in user accesses their account from
more than one independently signed-in session, simulating different devices: the current,
latest saved version of a note (including its deletion) is available from every session
(AC-011, AC-012).
"""

import secrets

from fastapi.testclient import TestClient


def test_tc060_note_created_and_edited_on_one_session_is_available_in_another_session(
    client: TestClient,
) -> None:
    email = "alice@example.com"
    pw = secrets.token_urlsafe(16)

    registered = client.post("/auth/register", json={"email": email, "password": pw})
    assert registered.status_code == 200, registered.text

    login_a = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_a.status_code == 200, login_a.text
    tok_a = login_a.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_a}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    patched = client.patch(
        f"/notes/{note_id}",
        json={"title": "Grocery List", "content": "Milk, eggs, bread"},
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["title"] == "Grocery List"
    assert patched.json()["content"] == "Milk, eggs, bread"

    login_b = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_b.status_code == 200, login_b.text
    tok_b = login_b.json()["token"]

    fetched = client.get(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_b}"})

    assert fetched.status_code == 200, fetched.text
    body = fetched.json()
    assert body["title"] == "Grocery List"
    assert body["content"] == "Milk, eggs, bread"


def test_tc062_note_deleted_on_one_session_no_longer_appears_on_another_session(
    client: TestClient,
) -> None:
    email = "grace@example.com"
    pw = secrets.token_urlsafe(16)

    registered = client.post("/auth/register", json={"email": email, "password": pw})
    assert registered.status_code == 200, registered.text

    login_a = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_a.status_code == 200, login_a.text
    tok_a = login_a.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_a}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    patched = client.patch(
        f"/notes/{note_id}",
        json={"title": "Old Draft"},
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert patched.status_code == 200, patched.text

    deleted = client.delete(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_a}"})
    assert deleted.status_code in (200, 204), deleted.text

    login_b = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_b.status_code == 200, login_b.text
    tok_b = login_b.json()["token"]

    listing = client.get("/notes", headers={"Authorization": f"Bearer {tok_b}"})
    assert listing.status_code == 200, listing.text
    titles = [note["title"] for note in listing.json()]
    assert "Old Draft" not in titles

    fetched = client.get(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_b}"})

    assert fetched.status_code == 404, fetched.text


def test_tc063_latest_saved_edit_is_returned_to_a_second_session_after_refresh(
    client: TestClient,
) -> None:
    email = "carol@example.com"
    pw = secrets.token_urlsafe(16)

    registered = client.post("/auth/register", json={"email": email, "password": pw})
    assert registered.status_code == 200, registered.text

    login_a = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_a.status_code == 200, login_a.text
    tok_a = login_a.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_a}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    first_patch = client.patch(
        f"/notes/{note_id}",
        json={"title": "Meeting Notes", "content": "Discuss Q1 budget"},
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert first_patch.status_code == 200, first_patch.text

    second_patch = client.patch(
        f"/notes/{note_id}",
        json={"content": "Discuss Q1 budget and hiring plan"},
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert second_patch.status_code == 200, second_patch.text
    assert second_patch.json()["content"] == "Discuss Q1 budget and hiring plan"
    assert second_patch.json()["updatedAt"] != first_patch.json()["updatedAt"]

    fetched_a = client.get(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_a}"})
    assert fetched_a.status_code == 200, fetched_a.text
    assert fetched_a.json()["content"] == "Discuss Q1 budget and hiring plan"

    login_b = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_b.status_code == 200, login_b.text
    tok_b = login_b.json()["token"]

    fetched_b = client.get(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_b}"})

    assert fetched_b.status_code == 200, fetched_b.text
    assert fetched_b.json()["content"] == "Discuss Q1 budget and hiring plan"
