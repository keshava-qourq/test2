"""POST /auth/register: AC-001 through AC-004.

`client` and `db_session` (tests/conftest.py) share one rolled-back transaction, so a
row this test creates is visible through either.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, verify_password
from app.models import User


def _email() -> str:
    return f"reg-{uuid4().hex[:12]}@example.com"


def test_ac001_registers_and_signs_in(client: TestClient) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)

    response = client.post("/auth/register", json={"email": email, "password": pw})

    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200
    assert me.json()["email"] == email
    assert me.json()["role"] == USER_ROLE


def test_ac002_rejects_a_taken_email(client: TestClient) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    first = client.post("/auth/register", json={"email": email, "password": pw})
    assert first.status_code == 200, first.text

    second = client.post(
        "/auth/register", json={"email": email, "password": secrets.token_urlsafe(16)}
    )

    assert second.status_code == 409
    assert "already" in second.json()["detail"]["message"].lower()


def test_ac003_rejects_an_invalid_email_naming_the_field(client: TestClient) -> None:
    response = client.post(
        "/auth/register", json={"email": "not-an-email", "password": secrets.token_urlsafe(16)}
    )

    assert response.status_code == 422
    assert response.json()["detail"]["field"] == "email"


def test_ac003_rejects_a_short_password_naming_the_field(client: TestClient) -> None:
    response = client.post("/auth/register", json={"email": _email(), "password": "short"})

    assert response.status_code == 422
    assert response.json()["detail"]["field"] == "password"


def test_ac004_stores_the_password_hashed_not_in_plain_text(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)

    response = client.post("/auth/register", json={"email": email, "password": pw})

    assert response.status_code == 200, response.text
    user = db_session.scalars(select(User).where(User.email == email)).first()
    assert user is not None
    assert user.password_hash != pw
    assert verify_password(pw, user.password_hash)
