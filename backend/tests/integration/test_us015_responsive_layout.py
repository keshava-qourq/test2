"""US-015: Use the app on desktop and mobile browsers.

Covers AC-034: the desktop layout's notes list and editor depend on the create, list,
edit and fetch endpoints of the notes API, which must all work correctly.

Covers AC-035: the mobile layout's editor, list, search and delete depend on the create,
edit, search and delete endpoints of the notes API, which must all work correctly.
"""

from fastapi.testclient import TestClient


def test_tc101_backend_supports_all_core_actions_behind_the_desktop_layout(
    auth_client: TestClient,
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]
    assert note_id

    listing = auth_client.get("/notes")
    assert listing.status_code == 200, listing.text
    listed = next(note for note in listing.json() if note["id"] == note_id)
    assert "title" in listed
    assert listed.get("updatedAt")

    patched = auth_client.patch(
        f"/notes/{note_id}",
        json={"title": "Desktop note", "content": "Content for desktop view"},
    )
    assert patched.status_code == 200, patched.text
    patched_body = patched.json()
    assert patched_body["title"] == "Desktop note"
    assert patched_body["content"] == "Content for desktop view"
    assert patched_body["updatedAt"] != created.json()["updatedAt"]

    fetched = auth_client.get(f"/notes/{note_id}")
    assert fetched.status_code == 200, fetched.text
    fetched_body = fetched.json()
    assert fetched_body["title"] == "Desktop note"
    assert fetched_body["content"] == "Content for desktop view"


def test_tc103_backend_supports_all_core_actions_behind_the_mobile_layout(
    auth_client: TestClient,
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]
    assert note_id

    patched = auth_client.patch(
        f"/notes/{note_id}",
        json={"title": "Mobile note", "content": "Content for mobile view"},
    )
    assert patched.status_code == 200, patched.text
    patched_body = patched.json()
    assert patched_body["title"] == "Mobile note"
    assert patched_body["content"] == "Content for mobile view"
    assert patched_body["updatedAt"] != created.json()["updatedAt"]

    searched = auth_client.get("/notes", params={"q": "Mobile"})
    assert searched.status_code == 200, searched.text
    search_results = searched.json()
    ids = [note["id"] for note in search_results]
    assert ids == [note_id]
    assert search_results[0]["title"] == "Mobile note"

    deleted = auth_client.delete(f"/notes/{note_id}")
    assert deleted.status_code in (200, 204), deleted.text

    listing = auth_client.get("/notes")
    assert listing.status_code == 200, listing.text
    remaining_ids = [note["id"] for note in listing.json()]
    assert note_id not in remaining_ids
    remaining_titles = [note["title"] for note in listing.json()]
    assert "Mobile note" not in remaining_titles
