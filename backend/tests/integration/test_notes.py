"""US-006: Create a note. US-004: See only my own notes. US-012: Search notes by keyword.

Covers POST /notes: a signed-in user can create a new empty note ready to be filled in
(AC-013), and once its content is saved it appears in the user's notes list, never in
another user's list (AC-014).

Also covers GET /notes and GET /notes/{id}: a signed-in user's notes list never includes
another user's notes (AC-009), and a direct fetch of another user's note by ID is refused
(AC-010).

Also covers GET /notes?q=: searching by keyword returns only the matching notes among the
signed-in user's own notes (AC-027), an unmatched term returns an empty, successful result
(AC-028), and clearing the term restores the full list (AC-029).
"""

import secrets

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


def test_tc050_notes_list_returns_only_the_signed_in_users_own_notes(
    client: TestClient,
) -> None:
    pw_alice = "Alice-P4ssword!1"
    pw_bob = "Bob-P4ssword!2"

    register_alice = client.post(
        "/auth/register", json={"email": "alice@example.com", "password": pw_alice}
    )
    assert register_alice.status_code == 200, register_alice.text
    tok_alice = register_alice.json()["token"]

    created_alice = client.post("/notes", headers={"Authorization": f"Bearer {tok_alice}"})
    assert created_alice.status_code == 201, created_alice.text
    note_a1_id = created_alice.json()["id"]

    register_bob = client.post(
        "/auth/register", json={"email": "bob@example.com", "password": pw_bob}
    )
    assert register_bob.status_code == 200, register_bob.text
    tok_bob = register_bob.json()["token"]

    created_bob = client.post("/notes", headers={"Authorization": f"Bearer {tok_bob}"})
    assert created_bob.status_code == 201, created_bob.text
    note_b1_id = created_bob.json()["id"]

    listing = client.get("/notes", headers={"Authorization": f"Bearer {tok_alice}"})
    assert listing.status_code == 200, listing.text
    ids = [note["id"] for note in listing.json()]

    assert ids == [note_a1_id]
    assert note_b1_id not in ids


def test_tc052_direct_fetch_of_another_users_note_by_id_is_refused(
    client: TestClient,
) -> None:
    pw_carol = "Carol-P4ssword!3"
    pw_dave = "Dave-P4ssword!4"

    register_carol = client.post(
        "/auth/register", json={"email": "carol@example.com", "password": pw_carol}
    )
    assert register_carol.status_code == 200, register_carol.text
    tok_carol = register_carol.json()["token"]

    created_carol = client.post("/notes", headers={"Authorization": f"Bearer {tok_carol}"})
    assert created_carol.status_code == 201, created_carol.text
    note_c1_id = created_carol.json()["id"]

    register_dave = client.post(
        "/auth/register", json={"email": "dave@example.com", "password": pw_dave}
    )
    assert register_dave.status_code == 200, register_dave.text
    tok_dave = register_dave.json()["token"]

    fetched = client.get(f"/notes/{note_c1_id}", headers={"Authorization": f"Bearer {tok_dave}"})

    assert fetched.status_code == 404, fetched.text
    assert "Private" not in fetched.text

    still_carols = client.get(
        f"/notes/{note_c1_id}", headers={"Authorization": f"Bearer {tok_carol}"}
    )
    assert still_carols.status_code == 200, still_carols.text
    assert still_carols.json()["id"] == note_c1_id


def test_tc037_edit_and_reopen_note_keeps_new_title_and_content(
    auth_client: TestClient,
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["title"] == ""
    assert body["content"] == ""
    note_id = body["id"]

    patched = auth_client.patch(
        f"/notes/{note_id}",
        json={"title": "Grocery List - Updated", "content": "Eggs, Milk, Bread, Coffee"},
    )

    assert patched.status_code == 200, patched.text
    patched_body = patched.json()
    assert patched_body["title"] == "Grocery List - Updated"
    assert patched_body["content"] == "Eggs, Milk, Bread, Coffee"
    assert patched_body["updatedAt"] != body["updatedAt"]

    reopened = auth_client.get(f"/notes/{note_id}")
    assert reopened.status_code == 200, reopened.text
    reopened_body = reopened.json()
    assert reopened_body["title"] == "Grocery List - Updated"
    assert reopened_body["content"] == "Eggs, Milk, Bread, Coffee"


def test_tc038_cannot_edit_another_users_note(client: TestClient) -> None:
    pw_a = secrets.token_urlsafe(16)
    pw_b = secrets.token_urlsafe(16)

    register_a = client.post(
        "/auth/register", json={"email": "note-edit-owner-a@example.com", "password": pw_a}
    )
    assert register_a.status_code == 200, register_a.text
    tok_a = register_a.json()["token"]

    register_b = client.post(
        "/auth/register", json={"email": "note-edit-owner-b@example.com", "password": pw_b}
    )
    assert register_b.status_code == 200, register_b.text
    tok_b = register_b.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_a}"})
    assert created.status_code == 201, created.text
    note_a_id = created.json()["id"]

    patched = client.patch(
        f"/notes/{note_a_id}",
        json={"title": "Hacked Title", "content": "Hacked content"},
        headers={"Authorization": f"Bearer {tok_b}"},
    )

    assert patched.status_code == 404, patched.text

    fetched = client.get(f"/notes/{note_a_id}", headers={"Authorization": f"Bearer {tok_a}"})
    assert fetched.status_code == 200, fetched.text
    fetched_body = fetched.json()
    assert fetched_body["title"] == ""
    assert fetched_body["content"] == ""


def test_tc039_editing_a_non_existent_note_is_rejected(auth_client: TestClient) -> None:
    patched = auth_client.patch(
        "/notes/999999",
        json={"title": "New Title", "content": "New content"},
    )

    assert patched.status_code == 404, patched.text


def test_tc040_clearing_title_and_content_saves_as_empty(auth_client: TestClient) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    filled = auth_client.patch(
        f"/notes/{note_id}",
        json={"title": "Draft Note", "content": "Some draft text"},
    )
    assert filled.status_code == 200, filled.text
    filled_body = filled.json()
    assert filled_body["title"] == "Draft Note"
    assert filled_body["content"] == "Some draft text"

    cleared = auth_client.patch(
        f"/notes/{note_id}",
        json={"title": "", "content": ""},
    )
    assert cleared.status_code == 200, cleared.text
    cleared_body = cleared.json()
    assert cleared_body["title"] == ""
    assert cleared_body["content"] == ""

    reopened = auth_client.get(f"/notes/{note_id}")
    assert reopened.status_code == 200, reopened.text
    reopened_body = reopened.json()
    assert reopened_body["title"] == ""
    assert reopened_body["content"] == ""


def test_tc043_delete_own_note_removes_it_from_the_list(auth_client: TestClient) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    patched = auth_client.patch(f"/notes/{note_id}", json={"title": "Shopping list"})
    assert patched.status_code == 200, patched.text
    assert patched.json()["title"] == "Shopping list"

    deleted = auth_client.delete(f"/notes/{note_id}")
    assert deleted.status_code == 204, deleted.text

    listing = auth_client.get("/notes")
    assert listing.status_code == 200, listing.text
    titles = [note["title"] for note in listing.json()]
    assert "Shopping list" not in titles


def test_tc045_deleting_another_users_note_is_rejected(client: TestClient) -> None:
    pw_a = secrets.token_urlsafe(16)
    pw_b = secrets.token_urlsafe(16)

    register_a = client.post(
        "/auth/register", json={"email": "note-delete-user-a@example.com", "password": pw_a}
    )
    assert register_a.status_code == 200, register_a.text
    tok_a = register_a.json()["token"]

    register_b = client.post(
        "/auth/register", json={"email": "note-delete-user-b@example.com", "password": pw_b}
    )
    assert register_b.status_code == 200, register_b.text
    tok_b = register_b.json()["token"]

    created_b = client.post("/notes", headers={"Authorization": f"Bearer {tok_b}"})
    assert created_b.status_code == 201, created_b.text
    note_b_id = created_b.json()["id"]

    patched_b = client.patch(
        f"/notes/{note_b_id}",
        json={"title": "Private thoughts"},
        headers={"Authorization": f"Bearer {tok_b}"},
    )
    assert patched_b.status_code == 200, patched_b.text

    deleted = client.delete(f"/notes/{note_b_id}", headers={"Authorization": f"Bearer {tok_a}"})
    assert deleted.status_code == 404, deleted.text

    still_there = client.get(f"/notes/{note_b_id}", headers={"Authorization": f"Bearer {tok_b}"})
    assert still_there.status_code == 200, still_there.text
    assert still_there.json()["title"] == "Private thoughts"


def test_tc047_deleting_an_already_deleted_note_is_rejected(auth_client: TestClient) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    patched = auth_client.patch(f"/notes/{note_id}", json={"title": "Temp note"})
    assert patched.status_code == 200, patched.text

    first_delete = auth_client.delete(f"/notes/{note_id}")
    assert first_delete.status_code == 204, first_delete.text

    second_delete = auth_client.delete(f"/notes/{note_id}")
    assert second_delete.status_code == 404, second_delete.text


def test_tc054_notes_list_returns_title_and_last_edited_time_for_each_note(
    client: TestClient,
) -> None:
    pw = secrets.token_urlsafe(16)

    registered = client.post("/auth/register", json={"email": "dana@example.com", "password": pw})
    assert registered.status_code == 200, registered.text
    tok = registered.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    created1 = client.post("/notes", headers=headers)
    assert created1.status_code == 201, created1.text
    id1 = created1.json()["id"]

    patched1 = client.patch(
        f"/notes/{id1}",
        json={"title": "Grocery List", "content": "Milk, eggs"},
        headers=headers,
    )
    assert patched1.status_code == 200, patched1.text
    updated_at1 = patched1.json()["updatedAt"]

    created2 = client.post("/notes", headers=headers)
    assert created2.status_code == 201, created2.text
    id2 = created2.json()["id"]

    patched2 = client.patch(
        f"/notes/{id2}",
        json={"title": "Meeting Notes", "content": "Discuss budget"},
        headers=headers,
    )
    assert patched2.status_code == 200, patched2.text
    updated_at2 = patched2.json()["updatedAt"]

    listing = client.get("/notes", headers=headers)
    assert listing.status_code == 200, listing.text
    by_id = {note["id"]: note for note in listing.json()}

    assert by_id[id1]["title"] == "Grocery List"
    assert by_id[id1]["updatedAt"] == updated_at1
    assert by_id[id2]["title"] == "Meeting Notes"
    assert by_id[id2]["updatedAt"] == updated_at2


def test_tc056_last_edited_time_updates_after_editing_a_note(client: TestClient) -> None:
    pw = secrets.token_urlsafe(16)

    registered = client.post("/auth/register", json={"email": "frank@example.com", "password": pw})
    assert registered.status_code == 200, registered.text
    tok = registered.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    created = client.post("/notes", headers=headers)
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    first_listing = client.get("/notes", headers=headers)
    assert first_listing.status_code == 200, first_listing.text
    first_item = next(n for n in first_listing.json() if n["id"] == note_id)
    t1 = first_item["updatedAt"]

    patched = client.patch(
        f"/notes/{note_id}",
        json={"title": "Updated Title", "content": "New content"},
        headers=headers,
    )
    assert patched.status_code == 200, patched.text
    patched_updated_at = patched.json()["updatedAt"]
    assert patched_updated_at > t1

    second_listing = client.get("/notes", headers=headers)
    assert second_listing.status_code == 200, second_listing.text
    second_item = next(n for n in second_listing.json() if n["id"] == note_id)
    assert second_item["updatedAt"] == patched_updated_at
    assert second_item["updatedAt"] > t1


def test_tc058_notes_list_is_empty_for_a_new_user_with_no_notes(client: TestClient) -> None:
    pw = secrets.token_urlsafe(16)

    registered = client.post("/auth/register", json={"email": "henry@example.com", "password": pw})
    assert registered.status_code == 200, registered.text
    tok = registered.json()["token"]

    listing = client.get("/notes", headers={"Authorization": f"Bearer {tok}"})
    assert listing.status_code == 200, listing.text
    assert listing.json() == []


def test_tc048_deleted_note_stays_absent_after_a_new_session(client: TestClient) -> None:
    email = "jane@example.com"
    pw = secrets.token_urlsafe(16)

    registered = client.post("/auth/register", json={"email": email, "password": pw})
    assert registered.status_code == 200, registered.text
    tok_a = registered.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_a}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    patched = client.patch(
        f"/notes/{note_id}",
        json={"title": "Old reminder"},
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert patched.status_code == 200, patched.text

    deleted = client.delete(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_a}"})
    assert deleted.status_code == 204, deleted.text

    logged_out = client.post("/auth/logout", headers={"Authorization": f"Bearer {tok_a}"})
    assert logged_out.status_code == 204, logged_out.text

    login_b = client.post("/auth/login", json={"email": email, "password": pw})
    assert login_b.status_code == 200, login_b.text
    tok_b = login_b.json()["token"]

    listing = client.get("/notes", headers={"Authorization": f"Bearer {tok_b}"})
    assert listing.status_code == 200, listing.text
    titles = [note["title"] for note in listing.json()]
    assert "Old reminder" not in titles


def _make_note(client: TestClient, title: str, content: str) -> str:
    created = client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]
    patched = client.patch(f"/notes/{note_id}", json={"title": title, "content": content})
    assert patched.status_code == 200, patched.text
    return note_id


def test_tc065_search_matches_title_and_content(auth_client: TestClient) -> None:
    _make_note(auth_client, "Grocery List", "milk, eggs, bread")
    _make_note(auth_client, "Meeting Notes", "Discuss budget for project Falcon")
    _make_note(auth_client, "Random Note", "Nothing special here")

    by_content = auth_client.get("/notes", params={"q": "budget"})
    assert by_content.status_code == 200, by_content.text
    titles_by_content = [note["title"] for note in by_content.json()]
    assert titles_by_content == ["Meeting Notes"]

    by_title = auth_client.get("/notes", params={"q": "Grocery"})
    assert by_title.status_code == 200, by_title.text
    titles_by_title = [note["title"] for note in by_title.json()]
    assert titles_by_title == ["Grocery List"]


def test_tc067_search_never_returns_another_users_notes(client: TestClient) -> None:
    pw_alice = secrets.token_urlsafe(16)
    pw_bob = secrets.token_urlsafe(16)

    register_alice = client.post(
        "/auth/register", json={"email": "alice-search@example.com", "password": pw_alice}
    )
    assert register_alice.status_code == 200, register_alice.text
    tok_alice = register_alice.json()["token"]

    register_bob = client.post(
        "/auth/register", json={"email": "bob-search@example.com", "password": pw_bob}
    )
    assert register_bob.status_code == 200, register_bob.text
    tok_bob = register_bob.json()["token"]

    headers_bob = {"Authorization": f"Bearer {tok_bob}"}
    headers_alice = {"Authorization": f"Bearer {tok_alice}"}

    created_bob = client.post("/notes", headers=headers_bob)
    assert created_bob.status_code == 201, created_bob.text
    note_bob_id = created_bob.json()["id"]
    patched_bob = client.patch(
        f"/notes/{note_bob_id}",
        json={"title": "Budget Report", "content": "Figures with the word budget inside"},
        headers=headers_bob,
    )
    assert patched_bob.status_code == 200, patched_bob.text

    created_alice = client.post("/notes", headers=headers_alice)
    assert created_alice.status_code == 201, created_alice.text
    note_alice_id = created_alice.json()["id"]
    patched_alice = client.patch(
        f"/notes/{note_alice_id}",
        json={"title": "Grocery List", "content": "milk, eggs, bread"},
        headers=headers_alice,
    )
    assert patched_alice.status_code == 200, patched_alice.text

    listing = client.get("/notes", params={"q": "budget"}, headers=headers_alice)
    assert listing.status_code == 200, listing.text
    assert listing.json() == []


def test_tc068_search_with_no_matches_returns_empty_list(auth_client: TestClient) -> None:
    _make_note(auth_client, "Grocery List", "milk, eggs, bread")
    _make_note(auth_client, "Meeting Notes", "Discuss budget for project Falcon")

    listing = auth_client.get("/notes", params={"q": "zzzznotfound"})
    assert listing.status_code == 200, listing.text
    assert listing.json() == []


def test_tc070_empty_search_term_returns_the_full_notes_list(auth_client: TestClient) -> None:
    _make_note(auth_client, "Grocery List", "milk, eggs, bread")
    _make_note(auth_client, "Meeting Notes", "Discuss budget for project Falcon")
    _make_note(auth_client, "Random Note", "Nothing special here")

    filtered = auth_client.get("/notes", params={"q": "budget"})
    assert filtered.status_code == 200, filtered.text
    titles_filtered = [note["title"] for note in filtered.json()]
    assert titles_filtered == ["Meeting Notes"]

    unfiltered = auth_client.get("/notes")
    assert unfiltered.status_code == 200, unfiltered.text
    titles_unfiltered = {note["title"] for note in unfiltered.json()}
    assert titles_unfiltered == {"Grocery List", "Meeting Notes", "Random Note"}
