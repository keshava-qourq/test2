"""US-011: Format note content with rich text.

Covers GET and PATCH /notes/{id}: bold, list and heading markup applied to a note's
content is saved and returned unchanged (AC-024), survives a sign-out and sign-back-in
(AC-025), and no image or file attachment is ever accepted onto a note, since attachments
are not supported (AC-026).
"""

import secrets

from fastapi.testclient import TestClient

FORMATTED_CONTENT = (
    "This is <b>bold</b> text with a list <ul><li>Milk</li><li>Eggs</li></ul> "
    "and a heading <h1>Shopping</h1>"
)


def test_tc080_save_note_content_with_bold_list_and_heading_markup(
    auth_client: TestClient,
) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]
    assert note_id

    patched = auth_client.patch(
        f"/notes/{note_id}",
        json={"content": FORMATTED_CONTENT},
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["content"] == FORMATTED_CONTENT

    fetched = auth_client.get(f"/notes/{note_id}")
    assert fetched.status_code == 200, fetched.text
    assert fetched.json()["content"] == FORMATTED_CONTENT


def test_tc082_formatting_survives_sign_out_and_sign_back_in(client: TestClient) -> None:
    email = "alice-richtext@example.com"
    pw = secrets.token_urlsafe(16)

    registered = client.post("/auth/register", json={"email": email, "password": pw})
    assert registered.status_code == 200, registered.text
    tok_a = registered.json()["token"]

    created = client.post("/notes", headers={"Authorization": f"Bearer {tok_a}"})
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    patched = client.patch(
        f"/notes/{note_id}",
        json={"content": FORMATTED_CONTENT},
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["content"] == FORMATTED_CONTENT

    logged_out = client.post("/auth/logout", headers={"Authorization": f"Bearer {tok_a}"})
    assert logged_out.status_code == 204, logged_out.text

    logged_in = client.post("/auth/login", json={"email": email, "password": pw})
    assert logged_in.status_code == 200, logged_in.text
    tok_b = logged_in.json()["token"]

    fetched = client.get(f"/notes/{note_id}", headers={"Authorization": f"Bearer {tok_b}"})
    assert fetched.status_code == 200, fetched.text
    assert fetched.json()["content"] == FORMATTED_CONTENT


def test_tc084_attempt_to_attach_a_file_to_a_note_is_rejected(auth_client: TestClient) -> None:
    created = auth_client.post("/notes")
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    png_bytes = (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
        b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\x00\x01"
        b"\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
    )

    attempted = auth_client.patch(
        f"/notes/{note_id}",
        files={"attachment": ("receipt.png", png_bytes, "image/png")},
    )
    assert attempted.status_code in (400, 404, 415, 422) or (
        attempted.status_code == 200 and "attachment" not in attempted.json()
    ), attempted.text

    fetched = auth_client.get(f"/notes/{note_id}")
    assert fetched.status_code == 200, fetched.text
    fetched_body = fetched.json()
    assert "attachment" not in fetched_body
    assert "attachments" not in fetched_body
    assert "image" not in fetched_body
    assert "file" not in fetched_body
    assert fetched_body["content"] in ("", None) or "<img" not in fetched_body["content"]
