"""US-001: Register with email and password.

Covers POST /auth/register: a valid signup creates an account and signs the visitor in
(AC-001), a duplicate email is rejected and named (AC-002), an invalid email format or a
password below the stated minimum is rejected and the offending field is named (AC-003),
and the password is never returned in the response nor stored anywhere in plain text
(AC-004).
"""

from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session


def test_tc027_register_with_valid_email_and_password_creates_account_and_signs_in(
    client: TestClient,
) -> None:
    email = "newuser1@example.com"
    pw = "Secur3P@ssw0rd!"

    response = client.post("/auth/register", json={"email": email, "password": pw})

    assert response.status_code == 200, response.text
    body = response.json()
    assert isinstance(body.get("token"), str)
    assert len(body["token"]) > 0


def test_tc029_registering_with_an_already_used_email_is_rejected(client: TestClient) -> None:
    email = "existing@example.com"
    pw = "Secur3P@ssw0rd!"
    first = client.post("/auth/register", json={"email": email, "password": pw})
    assert first.status_code == 200, first.text

    other_pw = "AnotherPass1!"
    response = client.post("/auth/register", json={"email": email, "password": other_pw})

    assert response.status_code == 409, response.text
    detail = response.text.lower()
    assert "already" in detail or "in use" in detail

    # Only the original account exists: it still signs in with its own password.
    login = client.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200, login.text


def test_tc031_registering_with_an_invalid_email_format_is_rejected(client: TestClient) -> None:
    pw = "Secur3P@ssw0rd!"

    response = client.post("/auth/register", json={"email": "not-an-email", "password": pw})

    assert response.status_code == 422, response.text
    assert "email" in response.text.lower()


def test_tc032_registering_with_a_password_below_the_minimum_requirements_is_rejected(
    client: TestClient,
) -> None:
    email = "newuser2@example.com"
    pw = "123"

    response = client.post("/auth/register", json={"email": email, "password": pw})

    assert response.status_code == 422, response.text
    assert "password" in response.text.lower()


def test_tc035_password_is_never_returned_and_is_stored_only_as_a_hash(
    client: TestClient, db_session: Session
) -> None:
    email = "hashcheck@example.com"
    pw = "Secur3P@ssw0rd!"

    response = client.post("/auth/register", json={"email": email, "password": pw})

    assert response.status_code == 200, response.text
    assert pw not in response.text

    table = (
        db_session.execute(
            text(
                "SELECT table_name FROM information_schema.columns "
                "WHERE table_schema = 'public' AND column_name = 'email'"
            )
        )
        .scalars()
        .first()
    )
    assert table, "no table with an email column was found to check the stored password"

    row = (
        db_session.execute(
            text('SELECT * FROM "' + table + '" WHERE email = :email'),
            {"email": email},
        )
        .mappings()
        .one()
    )

    stored_strings = [value for value in row.values() if isinstance(value, str)]
    assert pw not in stored_strings, "the plain-text password must never be stored"
    assert any(value not in (pw, email) and len(value) >= 20 for value in stored_strings), (
        "expected a stored hash value distinct from the plain-text password"
    )
