"""US-016: Use the app free of charge.

Covers AC-036: registering, creating a note, searching notes, and tagging a note never
prompt the user to pay, enter billing details, or subscribe.
"""

import secrets

from fastapi.testclient import TestClient

# Words that would signal a payment, billing or subscription prompt anywhere in a response.
_PAYMENT_WORDS = ("payment", "billing", "subscription", "subscribe", "card")


def _assert_no_payment_prompt(text: str) -> None:
    lowered = text.lower()
    for word in _PAYMENT_WORDS:
        assert word not in lowered, f"unexpected payment-related content: {word!r}"


def test_tc014_registration_never_requires_payment_or_billing_details(
    client: TestClient,
) -> None:
    email = "dana@example.com"
    pw = secrets.token_urlsafe(16)

    response = client.post("/auth/register", json={"email": email, "password": pw})

    assert response.status_code == 201, response.text
    body = response.json()
    assert isinstance(body.get("token"), str)
    assert len(body["token"]) > 0
    _assert_no_payment_prompt(response.text)


def test_tc015_creating_a_note_never_requires_payment(client: TestClient) -> None:
    email = "dana@example.com"
    pw = secrets.token_urlsafe(16)
    register = client.post("/auth/register", json={"email": email, "password": pw})
    assert register.status_code == 200, register.text
    tok = register.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    response = client.post("/notes", headers=headers)

    assert response.status_code == 201, response.text
    body = response.json()
    assert isinstance(body.get("id"), str) and body["id"]
    assert body["title"] == ""
    assert body["content"] == ""
    _assert_no_payment_prompt(response.text)

    listing = client.get("/notes", headers=headers)
    assert listing.status_code == 200, listing.text
    ids = [note["id"] for note in listing.json()]
    assert body["id"] in ids


def test_tc016_searching_notes_never_requires_payment(client: TestClient) -> None:
    email = "dana@example.com"
    pw = secrets.token_urlsafe(16)
    register = client.post("/auth/register", json={"email": email, "password": pw})
    assert register.status_code == 200, register.text
    tok = register.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    created = client.post("/notes", headers=headers)
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]
    patched = client.patch(
        f"/notes/{note_id}",
        json={"title": "Shopping list", "content": "Buy milk, eggs, and bread"},
        headers=headers,
    )
    assert patched.status_code == 200, patched.text

    response = client.get("/notes", params={"q": "shopping"}, headers=headers)

    assert response.status_code == 200, response.text
    body = response.json()
    titles = [note["title"] for note in body]
    assert "Shopping list" in titles
    _assert_no_payment_prompt(response.text)


def test_tc017_tagging_a_note_never_requires_payment(client: TestClient) -> None:
    email = "dana@example.com"
    pw = secrets.token_urlsafe(16)
    register = client.post("/auth/register", json={"email": email, "password": pw})
    assert register.status_code == 200, register.text
    tok = register.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    created = client.post("/notes", headers=headers)
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    response = client.post(f"/notes/{note_id}/tags", json={"name": "Work"}, headers=headers)

    assert response.status_code == 201, response.text
    assert "work" in response.text.lower()
    _assert_no_payment_prompt(response.text)
