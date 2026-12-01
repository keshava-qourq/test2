"""US-008: Auto-save while typing.

Covers PATCH /notes/{id}, which backs auto-save: a signed-in user's edits are stored
without pressing a save button (AC-016), the auto-saved content survives closing and
reopening the note (AC-017), and the response reports the save state so the interface
can show it (AC-018).
"""

import secrets

from fastapi.testclient import TestClient


def test_tc073_updating_note_content_via_the_auto_save_endpoint_persists_the_change(
    auth_client: TestClient,
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    patched = auth_client.patch(
        f"/notes/{note_id}",
        json={"content": "Draft paragraph one."},
    )
    assert patched.status_code == 200, patched.text
    patched_body = patched.json()
    assert patched_body["content"] == "Draft paragraph one."
    assert patched_body.get("saveState") == "saved"

    fetched = auth_client.get(f"/notes/{note_id}")
    assert fetched.status_code == 200, fetched.text
    assert fetched.json()["content"] == "Draft paragraph one."


def test_tc074_auto_save_cannot_update_a_note_owned_by_another_user(client: TestClient) -> None:
    pw_a = secrets.token_urlsafe(16)
    pw_b = secrets.token_urlsafe(16)

    register_a = client.post(
        "/auth/register", json={"email": "autosave-owner-a@example.com", "password": pw_a}
    )
    assert register_a.status_code == 200, register_a.text
    tok_a = register_a.json()["token"]

    register_b = client.post(
        "/auth/register", json={"email": "autosave-owner-b@example.com", "password": pw_b}
    )
    assert register_b.status_code == 200, register_b.text
    tok_b = register_b.json()["token"]

    created_b = client.post("/notes", headers={"Authorization": f"Bearer {tok_b}"})
    assert created_b.status_code == 201, created_b.text
    note_b_id = created_b.json()["id"]

    patched = client.patch(
        f"/notes/{note_b_id}",
        json={"content": "Hijacked text"},
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert patched.status_code == 404, patched.text

    still_bs = client.get(f"/notes/{note_b_id}", headers={"Authorization": f"Bearer {tok_b}"})
    assert still_bs.status_code == 200, still_bs.text
    assert still_bs.json()["content"] == ""


def test_tc076_auto_saved_content_is_retrievable_from_a_fresh_session_after_closing_and_reopening(
    client: TestClient,
) -> None:
    email = "alice-autosave@example.com"
    pw = secrets.token_urlsafe(16)

    registered = client.post("/auth/register", json={"email": email, "password": pw})
    assert registered.status_code == 200, registered.text
    tok_a = registered.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_a}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    patched = client.patch(
        f"/notes/{note_id}",
        json={"content": "Final paragraph saved automatically."},
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert patched.status_code == 200, patched.text

    logged_out = client.post("/auth/logout", headers={"Authorization": f"Bearer {tok_a}"})
    assert logged_out.status_code == 204, logged_out.text

    logged_in = client.post("/auth/login", json={"email": email, "password": pw})
    assert logged_in.status_code == 200, logged_in.text
    tok_b = logged_in.json()["token"]

    fetched = client.get(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_b}"})
    assert fetched.status_code == 200, fetched.text
    assert fetched.json()["content"] == "Final paragraph saved automatically."


def test_tc078_the_save_endpoint_reports_the_save_state_in_its_response(
    auth_client: TestClient,
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]
    created_updated_at = created.json()["updatedAt"]

    patched = auth_client.patch(
        f"/notes/{note_id}",
        json={"content": "Checking save state reporting."},
    )
    assert patched.status_code == 200, patched.text
    patched_body = patched.json()
    assert patched_body["saveState"] == "saved"
    assert patched_body["updatedAt"] != created_updated_at


def test_tc079_a_failed_save_on_a_missing_note_does_not_report_a_completed_state(
    auth_client: TestClient,
) -> None:
    patched = auth_client.patch(
        "/notes/999999",
        json={"content": "Attempted save on missing note."},
    )
    assert patched.status_code == 404, patched.text
    assert "saveState" not in patched.text
