"""POST /notes: AC-013, AC-014. GET /notes and GET /notes/{id}: AC-009, AC-010.

`client` and `db_session` (tests/conftest.py) share one rolled-back transaction, so a
note the route creates under `auth_client` is visible to `db_session` in the same test.
"""

import secrets
from datetime import UTC, datetime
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


def test_ac032_filtering_by_tag_lists_only_notes_carrying_it(auth_client: TestClient) -> None:
    tagged = auth_client.post("/notes").json()
    untagged = auth_client.post("/notes").json()
    auth_client.post(f"/notes/{tagged['id']}/tags", json={"name": "work"})

    response = auth_client.get("/notes", params={"tag": "work"})

    assert response.status_code == 200, response.text
    ids = [n["id"] for n in response.json()]
    assert tagged["id"] in ids
    assert untagged["id"] not in ids


def test_ac032_tag_filter_is_scoped_to_the_signed_in_users_own_notes(
    client: TestClient, db_session: Session
) -> None:
    tok_one = _signed_in(client, db_session)
    tok_two = _signed_in(client, db_session)
    headers_one = {"Authorization": f"Bearer {tok_one}"}
    headers_two = {"Authorization": f"Bearer {tok_two}"}

    note_one = client.post("/notes", headers=headers_one).json()
    note_two = client.post("/notes", headers=headers_two).json()
    client.post(f"/notes/{note_one['id']}/tags", json={"name": "work"}, headers=headers_one)
    client.post(f"/notes/{note_two['id']}/tags", json={"name": "work"}, headers=headers_two)

    response = client.get("/notes", params={"tag": "work"}, headers=headers_one)

    assert response.status_code == 200, response.text
    ids = [n["id"] for n in response.json()]
    assert note_one["id"] in ids
    assert note_two["id"] not in ids


def test_ac033_clearing_the_tag_filter_shows_the_full_list_again(auth_client: TestClient) -> None:
    tagged = auth_client.post("/notes").json()
    other = auth_client.post("/notes").json()
    auth_client.post(f"/notes/{tagged['id']}/tags", json={"name": "work"})

    filtered = auth_client.get("/notes", params={"tag": "work"})
    assert filtered.status_code == 200, filtered.text
    assert other["id"] not in [n["id"] for n in filtered.json()]

    cleared = auth_client.get("/notes")

    assert cleared.status_code == 200, cleared.text
    ids = [n["id"] for n in cleared.json()]
    assert tagged["id"] in ids
    assert other["id"] in ids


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


def test_ac011_signing_in_on_another_device_shows_the_current_version_of_a_note(
    client: TestClient, db_session: Session
) -> None:
    """AC-011: a note created or edited on one device is available, current, when the
    same user signs in from another device (here, a second session/token for the same
    account, standing in for a second device)."""
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    device_a = client.post("/auth/login", json={"email": email, "password": pw})
    assert device_a.status_code == 200, device_a.text
    tok_a = device_a.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_a}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    # Edited and saved on device A.
    note = db_session.get(Note, note_id)
    assert note is not None
    note.title = "Trip itinerary"
    note.content = "Flight at 9am"
    note.updated_at = datetime.now(UTC)
    db_session.flush()

    # Signing in on another device (a fresh session for the same account) returns the
    # current version, not the empty one that existed when it was first created.
    device_b = client.post("/auth/login", json={"email": email, "password": pw})
    assert device_b.status_code == 200, device_b.text
    tok_b = device_b.json()["token"]

    response = client.get(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_b}"})

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["title"] == "Trip itinerary"
    assert body["content"] == "Flight at 9am"


def test_ac012_reopening_on_another_signed_in_device_shows_the_latest_saved_content(
    client: TestClient, db_session: Session
) -> None:
    """AC-012: once a note is saved on one device, refreshing or reopening the app on
    another already signed-in device shows the latest saved content, in both the list
    and the single-note fetch."""
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    device_a = client.post("/auth/login", json={"email": email, "password": pw})
    tok_a = device_a.json()["token"]
    device_b = client.post("/auth/login", json={"email": email, "password": pw})
    tok_b = device_b.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_a}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    # Before any edit, device B's first look sees the still-empty note.
    first_look = client.get("/notes", headers={"Authorization": f"Bearer {tok_b}"})
    assert first_look.status_code == 200, first_look.text
    first_item = next(n for n in first_look.json() if n["id"] == note_id)
    assert first_item["title"] == ""

    # Edited and saved on device A.
    note = db_session.get(Note, note_id)
    assert note is not None
    note.title = "Grocery list"
    note.content = "Milk, eggs, bread"
    note.updated_at = datetime.now(UTC)
    db_session.flush()

    # Reopening the app on device B shows the latest saved content, in the list...
    second_look = client.get("/notes", headers={"Authorization": f"Bearer {tok_b}"})
    assert second_look.status_code == 200, second_look.text
    second_item = next(n for n in second_look.json() if n["id"] == note_id)
    assert second_item["title"] == "Grocery list"
    assert second_item["updatedAt"] != first_item["updatedAt"]

    # ...and in the single-note fetch.
    fetched = client.get(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_b}"})
    assert fetched.status_code == 200, fetched.text
    assert fetched.json()["title"] == "Grocery list"
    assert fetched.json()["content"] == "Milk, eggs, bread"


def test_ac015_editing_title_and_content_is_retained_when_reopened(
    auth_client: TestClient,
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]
    original_updated_at = created.json()["updatedAt"]

    response = auth_client.patch(
        f"/notes/{note_id}",
        json={"title": "Weekly review", "content": "Ship the report"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["title"] == "Weekly review"
    assert body["content"] == "Ship the report"
    assert body["updatedAt"] != original_updated_at

    reopened = auth_client.get(f"/notes/{note_id}")
    assert reopened.status_code == 200, reopened.text
    assert reopened.json()["title"] == "Weekly review"
    assert reopened.json()["content"] == "Ship the report"


def test_ac015_updates_only_the_field_sent(auth_client: TestClient) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    first = auth_client.patch(f"/notes/{note_id}", json={"title": "Draft title"})
    assert first.status_code == 200, first.text
    assert first.json()["title"] == "Draft title"
    assert first.json()["content"] == ""

    second = auth_client.patch(f"/notes/{note_id}", json={"content": "Draft body"})
    assert second.status_code == 200, second.text
    assert second.json()["title"] == "Draft title"
    assert second.json()["content"] == "Draft body"


def test_ac015_editing_another_users_note_is_refused_as_not_found(
    client: TestClient, db_session: Session
) -> None:
    tok_owner = _signed_in(client, db_session)
    tok_other = _signed_in(client, db_session)

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_owner}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    response = client.patch(
        f"/notes/{note_id}",
        json={"title": "Hijacked"},
        headers={"Authorization": f"Bearer {tok_other}"},
    )

    assert response.status_code == 404, response.text


def test_ac015_editing_a_note_that_does_not_exist_is_also_not_found(
    auth_client: TestClient,
) -> None:
    response = auth_client.patch(f"/notes/{uuid4()}", json={"title": "Nope"})

    assert response.status_code == 404, response.text


def test_ac011_a_note_belonging_to_another_users_account_is_never_shown_as_current(
    client: TestClient, db_session: Session
) -> None:
    """NFR-005 for AC-011: "available on another device" only ever means the signed-in
    user's own devices -- a direct reference to another user's note still 404s."""
    tok_owner = _signed_in(client, db_session)
    tok_other = _signed_in(client, db_session)

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_owner}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    note = db_session.get(Note, note_id)
    assert note is not None
    note.title = "Owner's private note"
    note.updated_at = datetime.now(UTC)
    db_session.flush()

    response = client.get(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_other}"})

    assert response.status_code == 404, response.text


def test_ac019_deleting_a_note_removes_it_from_the_list(
    auth_client: TestClient, db_session: Session
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    response = auth_client.delete(f"/notes/{note_id}")

    assert response.status_code == 204, response.text
    assert db_session.get(Note, note_id) is None
    listing = auth_client.get("/notes")
    assert listing.status_code == 200, listing.text
    assert note_id not in [note["id"] for note in listing.json()]


def test_ac020_deleted_note_no_longer_appears_after_reopening(auth_client: TestClient) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    delete_response = auth_client.delete(f"/notes/{note_id}")
    assert delete_response.status_code == 204, delete_response.text

    # "Reopening the app" simply means fetching the note again: it is gone.
    fetch_response = auth_client.get(f"/notes/{note_id}")
    assert fetch_response.status_code == 404, fetch_response.text


def test_ac019_deleting_another_users_note_is_refused_as_not_found(
    client: TestClient, db_session: Session
) -> None:
    tok_owner = _signed_in(client, db_session)
    tok_other = _signed_in(client, db_session)

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_owner}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    response = client.delete(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_other}"})

    assert response.status_code == 404, response.text
    assert db_session.get(Note, note_id) is not None


def test_ac019_deleting_a_note_that_does_not_exist_is_also_not_found(
    auth_client: TestClient,
) -> None:
    response = auth_client.delete(f"/notes/{uuid4()}")

    assert response.status_code == 404, response.text


def test_ac021_each_note_in_the_list_shows_its_title_and_last_edited_time(
    auth_client: TestClient, db_session: Session
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    note = db_session.get(Note, note_id)
    assert note is not None
    note.title = "Weekend plans"
    db_session.flush()

    response = auth_client.get("/notes")

    assert response.status_code == 200, response.text
    item = next(n for n in response.json() if n["id"] == note_id)
    assert item["title"] == "Weekend plans"
    assert item["updatedAt"]
    assert "content" not in item


def test_ac022_editing_a_note_updates_its_last_edited_time_in_the_list(
    auth_client: TestClient,
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    before = next(n for n in auth_client.get("/notes").json() if n["id"] == note_id)

    edited = auth_client.patch(f"/notes/{note_id}", json={"title": "Updated title"})
    assert edited.status_code == 200, edited.text

    after = next(n for n in auth_client.get("/notes").json() if n["id"] == note_id)

    assert after["title"] == "Updated title"
    assert after["updatedAt"] != before["updatedAt"]
    assert datetime.fromisoformat(after["updatedAt"]) > datetime.fromisoformat(before["updatedAt"])


def test_ac023_no_notes_yet_the_list_is_empty(auth_client: TestClient) -> None:
    response = auth_client.get("/notes")

    assert response.status_code == 200, response.text
    assert response.json() == []


def test_ac016_pausing_while_typing_saves_without_a_save_button(
    auth_client: TestClient,
) -> None:
    """AC-016: there is no explicit save action -- sending the current title/content as
    the user pauses is itself what persists the change."""
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    response = auth_client.patch(
        f"/notes/{note_id}",
        json={"title": "First draft", "content": "Typed so far"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["title"] == "First draft"
    assert body["content"] == "Typed so far"


def test_ac017_auto_saved_content_is_present_after_close_and_reopen(
    auth_client: TestClient,
) -> None:
    """AC-017: once auto-saved, closing (no further request) and reopening (a fresh GET)
    returns the same content."""
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    saved = auth_client.patch(
        f"/notes/{note_id}",
        json={"title": "Reopened later", "content": "Still here"},
    )
    assert saved.status_code == 200, saved.text

    reopened = auth_client.get(f"/notes/{note_id}")

    assert reopened.status_code == 200, reopened.text
    assert reopened.json()["title"] == "Reopened later"
    assert reopened.json()["content"] == "Still here"


def test_ac018_save_response_reports_last_edited_time_and_save_state(
    auth_client: TestClient,
) -> None:
    """AC-018: the response carries the save state and an updated last-edited time, so
    the interface can show that the save is complete."""
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]
    original_updated_at = created.json()["updatedAt"]

    response = auth_client.patch(f"/notes/{note_id}", json={"title": "In progress"})

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["saveState"] == "saved"
    assert body["updatedAt"] != original_updated_at


def test_ac018_each_auto_save_advances_the_last_edited_time(
    auth_client: TestClient,
) -> None:
    """AC-018: successive auto-saves keep moving the last-edited time forward, so the
    interface can reflect that a later save has completed."""
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    first = auth_client.patch(f"/notes/{note_id}", json={"content": "a"})
    assert first.status_code == 200, first.text

    second = auth_client.patch(f"/notes/{note_id}", json={"content": "ab"})
    assert second.status_code == 200, second.text

    assert datetime.fromisoformat(second.json()["updatedAt"]) >= datetime.fromisoformat(
        first.json()["updatedAt"]
    )
    assert second.json()["saveState"] == "saved"


def test_ac025_bold_list_and_heading_markup_is_preserved_through_save_and_reopen(
    auth_client: TestClient,
) -> None:
    """AC-025: the bold, list and heading markup applied in the editor is stored and
    returned unchanged, so reopening the note shows the same formatting."""
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    rich_content = (
        "<h1>Weekly plan</h1>"
        "<p><strong>Bold intro</strong></p>"
        "<ul><li>First item</li><li>Second item</li></ul>"
    )

    saved = auth_client.patch(f"/notes/{note_id}", json={"content": rich_content})
    assert saved.status_code == 200, saved.text
    assert saved.json()["content"] == rich_content

    reopened = auth_client.get(f"/notes/{note_id}")
    assert reopened.status_code == 200, reopened.text
    assert reopened.json()["content"] == rich_content


def test_ac025_formatting_round_trips_through_a_fresh_session(
    client: TestClient, db_session: Session
) -> None:
    """AC-025: closing and reopening a note -- even from a new signed-in session --
    keeps the formatting as it was saved."""
    tok = _signed_in(client, db_session)
    headers = {"Authorization": f"Bearer {tok}"}
    created = client.post("/notes", headers=headers)
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    rich_content = "<h2>Heading</h2><ol><li>Step one</li></ol><p><strong>Done</strong></p>"
    saved = client.patch(f"/notes/{note_id}", json={"content": rich_content}, headers=headers)
    assert saved.status_code == 200, saved.text

    reopened = client.get(f"/notes/{note_id}", headers=headers)
    assert reopened.status_code == 200, reopened.text
    assert reopened.json()["content"] == rich_content


def test_ac026_the_note_schemas_offer_no_attachment_field(auth_client: TestClient) -> None:
    """AC-026: attachments are not supported, so no attachment-related field is part of
    the note's request or response shape."""
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    for field in ("attachments", "attachmentUrl", "attachmentIds", "files", "images"):
        assert field not in created.json()

    response = auth_client.get(f"/notes/{note_id}")
    assert response.status_code == 200, response.text
    for field in ("attachments", "attachmentUrl", "attachmentIds", "files", "images"):
        assert field not in response.json()


def test_ac026_sending_an_attachment_field_is_ignored_not_stored(
    auth_client: TestClient,
) -> None:
    """AC-026: an attempt to attach a file has nothing to take effect on -- the field is
    simply not part of the saved note."""
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    response = auth_client.patch(
        f"/notes/{note_id}",
        json={"content": "Body text", "attachmentUrl": "https://example.com/file.png"},
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["content"] == "Body text"
    assert "attachmentUrl" not in body
    assert "attachments" not in body


def test_ac027_search_matches_only_notes_whose_title_or_content_contain_the_keyword(
    auth_client: TestClient, db_session: Session
) -> None:
    """AC-027: a search for a word lists only the signed-in user's notes whose title or
    content contain it, leaving unrelated notes of theirs out of the results."""
    matching_title = auth_client.post("/notes")
    assert matching_title.status_code == 201, matching_title.text
    matching_content = auth_client.post("/notes")
    assert matching_content.status_code == 201, matching_content.text
    unrelated = auth_client.post("/notes")
    assert unrelated.status_code == 201, unrelated.text

    note_title = db_session.get(Note, matching_title.json()["id"])
    note_content = db_session.get(Note, matching_content.json()["id"])
    note_other = db_session.get(Note, unrelated.json()["id"])
    assert note_title is not None
    assert note_content is not None
    assert note_other is not None
    note_title.title = "Garden chores"
    note_title.content = "Weed the beds"
    note_content.title = "Weekend plans"
    note_content.content = "Mow the garden on Saturday"
    note_other.title = "Budget"
    note_other.content = "Review spending"
    db_session.flush()

    response = auth_client.get("/notes", params={"q": "garden"})

    assert response.status_code == 200, response.text
    ids = {n["id"] for n in response.json()}
    assert note_title.id in ids
    assert note_content.id in ids
    assert note_other.id not in ids


def test_ac027_search_is_scoped_to_the_signed_in_users_own_notes(
    client: TestClient, db_session: Session
) -> None:
    """AC-027: a search never surfaces another user's note, even when its title or
    content matches the keyword."""
    tok_owner = _signed_in(client, db_session)
    tok_other = _signed_in(client, db_session)

    other_note = client.post("/notes", headers={"Authorization": f"Bearer {tok_other}"})
    assert other_note.status_code == 201, other_note.text
    note = db_session.get(Note, other_note.json()["id"])
    assert note is not None
    note.title = "Shared keyword project"
    db_session.flush()

    response = client.get(
        "/notes", params={"q": "keyword"}, headers={"Authorization": f"Bearer {tok_owner}"}
    )

    assert response.status_code == 200, response.text
    assert other_note.json()["id"] not in [n["id"] for n in response.json()]


def test_ac028_no_note_matches_the_search_term_the_list_is_empty(
    auth_client: TestClient, db_session: Session
) -> None:
    """AC-028: when no note matches the search term, the list comes back empty so the
    interface can show a clear no-results message."""
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note = db_session.get(Note, created.json()["id"])
    assert note is not None
    note.title = "Recipe ideas"
    note.content = "Try the lasagna"
    db_session.flush()

    response = auth_client.get("/notes", params={"q": "no-note-has-this-keyword"})

    assert response.status_code == 200, response.text
    assert response.json() == []


def test_ac029_clearing_the_search_box_shows_the_full_notes_list_again(
    auth_client: TestClient, db_session: Session
) -> None:
    """AC-029: once the search box is cleared, requesting the list without a keyword
    shows every one of the signed-in user's notes again."""
    first = auth_client.post("/notes")
    second = auth_client.post("/notes")
    assert first.status_code == second.status_code == 201

    note_first = db_session.get(Note, first.json()["id"])
    note_second = db_session.get(Note, second.json()["id"])
    assert note_first is not None
    assert note_second is not None
    note_first.title = "Only this one matches"
    note_second.title = "Something else entirely"
    db_session.flush()

    narrowed = auth_client.get("/notes", params={"q": "matches"})
    assert narrowed.status_code == 200, narrowed.text
    assert [n["id"] for n in narrowed.json()] == [note_first.id]

    reset = auth_client.get("/notes", params={"q": ""})
    assert reset.status_code == 200, reset.text
    ids = {n["id"] for n in reset.json()}
    assert {note_first.id, note_second.id} <= ids
