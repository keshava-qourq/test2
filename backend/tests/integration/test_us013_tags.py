"""US-013: Create and apply tags.

Covers POST /notes/{id}/tags: adding a new tag while viewing/editing a note creates it (if
new) and attaches it to the note, and the tag becomes available to apply to other notes
(AC-030).

Also covers DELETE /notes/{id}/tags/{tag_id}: removing a tag from a note detaches it from
that note only, while it stays attached to any other note that has it and remains in the
user's tag list (AC-031).
"""

import secrets

from fastapi.testclient import TestClient


def test_tc092_create_and_attach_a_new_tag_to_a_note(auth_client: TestClient) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_1_id = created.json()["id"]

    attached = auth_client.post(f"/notes/{note_1_id}/tags", json={"name": "Recipes"})
    assert attached.status_code == 201, attached.text
    tag_body = attached.json()
    assert tag_body["name"] == "Recipes"
    assert tag_body.get("id")

    fetched = auth_client.get(f"/notes/{note_1_id}")
    assert fetched.status_code == 200, fetched.text
    note_tag_names = [tag["name"] for tag in fetched.json().get("tags", [])]
    assert "Recipes" in note_tag_names

    tags_listing = auth_client.get("/tags")
    assert tags_listing.status_code == 200, tags_listing.text
    tag_names = [tag["name"] for tag in tags_listing.json()]
    assert "Recipes" in tag_names


def test_tc093_apply_an_existing_tag_to_a_second_note_without_duplicating_it(
    auth_client: TestClient,
) -> None:
    created_1 = auth_client.post("/notes")
    assert created_1.status_code == 201, created_1.text
    note_1_id = created_1.json()["id"]

    first_attach = auth_client.post(f"/notes/{note_1_id}/tags", json={"name": "Recipes"})
    assert first_attach.status_code == 201, first_attach.text

    created_2 = auth_client.post("/notes")
    assert created_2.status_code == 201, created_2.text
    note_2_id = created_2.json()["id"]

    second_attach = auth_client.post(f"/notes/{note_2_id}/tags", json={"name": "Recipes"})
    assert second_attach.status_code == 201, second_attach.text
    assert second_attach.json()["name"] == "Recipes"

    tags_listing = auth_client.get("/tags")
    assert tags_listing.status_code == 200, tags_listing.text
    tag_names = [tag["name"] for tag in tags_listing.json()]
    assert tag_names.count("Recipes") == 1

    fetched_2 = auth_client.get(f"/notes/{note_2_id}")
    assert fetched_2.status_code == 200, fetched_2.text
    note_2_tag_names = [tag["name"] for tag in fetched_2.json().get("tags", [])]
    assert "Recipes" in note_2_tag_names


def test_tc094_cannot_attach_a_tag_to_another_users_note(client: TestClient) -> None:
    pw_a = secrets.token_urlsafe(16)
    pw_b = secrets.token_urlsafe(16)

    register_a = client.post(
        "/auth/register", json={"email": "tag-owner-a@example.com", "password": pw_a}
    )
    assert register_a.status_code == 200, register_a.text
    tok_a = register_a.json()["token"]

    register_b = client.post(
        "/auth/register", json={"email": "tag-owner-b@example.com", "password": pw_b}
    )
    assert register_b.status_code == 200, register_b.text
    tok_b = register_b.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_b}"})
    assert created.status_code == 201, created.text
    note_other_id = created.json()["id"]

    attached = client.post(
        f"/notes/{note_other_id}/tags",
        json={"name": "Work"},
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert attached.status_code == 404, attached.text

    tags_a = client.get("/tags", headers={"Authorization": f"Bearer {tok_a}"})
    assert tags_a.status_code == 200, tags_a.text
    tag_names_a = [tag["name"] for tag in tags_a.json()]
    assert "Work" not in tag_names_a


def test_tc096_remove_a_tag_from_a_note(auth_client: TestClient) -> None:
    created_1 = auth_client.post("/notes")
    assert created_1.status_code == 201, created_1.text
    note_1_id = created_1.json()["id"]

    created_2 = auth_client.post("/notes")
    assert created_2.status_code == 201, created_2.text
    note_2_id = created_2.json()["id"]

    attach_1 = auth_client.post(f"/notes/{note_1_id}/tags", json={"name": "Recipes"})
    assert attach_1.status_code == 201, attach_1.text

    attach_2 = auth_client.post(f"/notes/{note_2_id}/tags", json={"name": "Recipes"})
    assert attach_2.status_code == 201, attach_2.text
    assert attach_2.json()["name"] == "Recipes"

    fetched_1 = auth_client.get(f"/notes/{note_1_id}")
    assert fetched_1.status_code == 200, fetched_1.text
    note_1_tags = fetched_1.json().get("tags", [])
    tag_id_recipes = next(
        (tag["id"] for tag in note_1_tags if tag["name"] == "Recipes"),
        attach_1.json()["id"],
    )
    assert tag_id_recipes

    deleted = auth_client.delete(f"/notes/{note_1_id}/tags/{tag_id_recipes}")
    assert deleted.status_code == 204, deleted.text

    refetched_1 = auth_client.get(f"/notes/{note_1_id}")
    assert refetched_1.status_code == 200, refetched_1.text
    note_1_tag_names = [tag["name"] for tag in refetched_1.json().get("tags", [])]
    assert "Recipes" not in note_1_tag_names

    tags_listing = auth_client.get("/tags")
    assert tags_listing.status_code == 200, tags_listing.text
    tag_names = [tag["name"] for tag in tags_listing.json()]
    assert "Recipes" in tag_names


def test_tc097_cannot_remove_a_tag_that_is_not_attached_to_the_note(
    auth_client: TestClient,
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_3_id = created.json()["id"]

    deleted = auth_client.delete(f"/notes/{note_3_id}/tags/9999")
    assert deleted.status_code == 404, deleted.text

    fetched = auth_client.get(f"/notes/{note_3_id}")
    assert fetched.status_code == 200, fetched.text
    assert fetched.json().get("tags", []) == []


def test_tc098_cannot_remove_a_tag_from_another_users_note(client: TestClient) -> None:
    pw_a = secrets.token_urlsafe(16)
    pw_b = secrets.token_urlsafe(16)

    register_a = client.post(
        "/auth/register", json={"email": "tag-delete-owner-a@example.com", "password": pw_a}
    )
    assert register_a.status_code == 200, register_a.text
    tok_a = register_a.json()["token"]

    register_b = client.post(
        "/auth/register", json={"email": "tag-delete-owner-b@example.com", "password": pw_b}
    )
    assert register_b.status_code == 200, register_b.text
    tok_b = register_b.json()["token"]
    headers_b = {"Authorization": f"Bearer {tok_b}"}

    created = client.post("/notes", headers=headers_b)
    assert created.status_code == 201, created.text
    note_other_id = created.json()["id"]

    attached = client.post(
        f"/notes/{note_other_id}/tags", json={"name": "Secret"}, headers=headers_b
    )
    assert attached.status_code == 201, attached.text
    tag_777 = attached.json()["id"]

    deleted = client.delete(
        f"/notes/{note_other_id}/tags/{tag_777}",
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert deleted.status_code == 404, deleted.text

    fetched = client.get(f"/notes/{note_other_id}", headers=headers_b)
    assert fetched.status_code == 200, fetched.text
    note_tag_names = [tag["name"] for tag in fetched.json().get("tags", [])]
    assert "Secret" in note_tag_names
