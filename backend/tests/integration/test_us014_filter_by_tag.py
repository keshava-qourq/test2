"""US-014: Filter notes by tag.

Covers GET /notes?tag=: filtering by a tag returns only the notes carrying it (AC-032),
and clearing the filter (no tag parameter) restores the user's full notes list (AC-033).
"""

import secrets

from fastapi.testclient import TestClient


def _make_note(client: TestClient, title: str, content: str, tags: list[str]) -> str:
    created = client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]
    patched = client.patch(f"/notes/{note_id}", json={"title": title, "content": content})
    assert patched.status_code == 200, patched.text
    for tag in tags:
        attached = client.post(f"/notes/{note_id}/tags", json={"name": tag})
        assert attached.status_code == 201, attached.text
    return note_id


def test_tc086_filtering_by_tag_returns_only_matching_notes(auth_client: TestClient) -> None:
    _make_note(auth_client, "Groceries", "Buy milk and eggs", ["shopping"])
    _make_note(auth_client, "Team meeting", "Discuss roadmap", ["work"])
    _make_note(auth_client, "Budget plan", "Q4 numbers", ["work", "personal"])

    listing = auth_client.get("/notes", params={"tag": "work"})
    assert listing.status_code == 200, listing.text
    titles = [note["title"] for note in listing.json()]
    assert set(titles) == {"Team meeting", "Budget plan"}
    assert "Groceries" not in titles


def test_tc087_filtering_by_a_tag_with_no_matching_notes_returns_an_empty_list(
    auth_client: TestClient,
) -> None:
    _make_note(auth_client, "Groceries", "Buy milk and eggs", ["shopping"])
    _make_note(auth_client, "Team meeting", "Discuss roadmap", ["work"])

    listing = auth_client.get("/notes", params={"tag": "urgent"})
    assert listing.status_code == 200, listing.text
    assert listing.json() == []


def test_tc088_filtering_by_tag_never_returns_another_users_notes(client: TestClient) -> None:
    pw_a = secrets.token_urlsafe(16)
    pw_b = secrets.token_urlsafe(16)

    register_a = client.post(
        "/auth/register", json={"email": "tag-filter-owner-a@example.com", "password": pw_a}
    )
    assert register_a.status_code == 200, register_a.text
    tok_a = register_a.json()["token"]
    headers_a = {"Authorization": f"Bearer {tok_a}"}

    register_b = client.post(
        "/auth/register", json={"email": "tag-filter-owner-b@example.com", "password": pw_b}
    )
    assert register_b.status_code == 200, register_b.text
    tok_b = register_b.json()["token"]
    headers_b = {"Authorization": f"Bearer {tok_b}"}

    created_a = client.post("/notes", headers=headers_a)
    assert created_a.status_code == 201, created_a.text
    note_a_id = created_a.json()["id"]
    patched_a = client.patch(
        f"/notes/{note_a_id}",
        json={"title": "Secret plan", "content": "Private roadmap"},
        headers=headers_a,
    )
    assert patched_a.status_code == 200, patched_a.text
    attached_a = client.post(
        f"/notes/{note_a_id}/tags", json={"name": "confidential"}, headers=headers_a
    )
    assert attached_a.status_code == 201, attached_a.text

    listing_b = client.get("/notes", params={"tag": "confidential"}, headers=headers_b)
    assert listing_b.status_code == 200, listing_b.text
    assert listing_b.json() == []
    titles_b = [note["title"] for note in listing_b.json()]
    assert "Secret plan" not in titles_b


def test_tc090_requesting_notes_without_a_tag_parameter_returns_the_full_list(
    auth_client: TestClient,
) -> None:
    _make_note(auth_client, "Team meeting", "Discuss roadmap", ["work"])
    _make_note(auth_client, "Weekend trip", "Plan the hike", ["personal"])

    filtered = auth_client.get("/notes", params={"tag": "work"})
    assert filtered.status_code == 200, filtered.text
    filtered_titles = [note["title"] for note in filtered.json()]
    assert filtered_titles == ["Team meeting"]

    unfiltered = auth_client.get("/notes")
    assert unfiltered.status_code == 200, unfiltered.text
    unfiltered_titles = {note["title"] for note in unfiltered.json()}
    assert unfiltered_titles == {"Team meeting", "Weekend trip"}
