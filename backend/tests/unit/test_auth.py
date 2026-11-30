"""POST /auth/login: AC-005, AC-006.

`client` and `db_session` (tests/conftest.py) share one rolled-back transaction, so a
user this test creates through `ensure_user` is visible to the route under `client`.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user


def _email() -> str:
    return f"login-{uuid4().hex[:12]}@example.com"


def test_ac005_correct_credentials_sign_in_and_issue_a_session(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    response = client.post("/auth/login", json={"email": email, "password": pw})

    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200
    assert me.json()["email"] == email


def test_ac006_rejects_an_unregistered_email(client: TestClient) -> None:
    response = client.post(
        "/auth/login", json={"email": _email(), "password": secrets.token_urlsafe(16)}
    )

    assert response.status_code == 401
    assert response.json()["detail"]["message"] == "Wrong email or password."
    assert "field" not in response.json()["detail"]


def test_ac006_rejects_an_incorrect_password(client: TestClient, db_session: Session) -> None:
    email = _email()
    ensure_user(db_session, email=email, password=secrets.token_urlsafe(16), role=USER_ROLE)

    response = client.post(
        "/auth/login", json={"email": email, "password": secrets.token_urlsafe(16)}
    )

    assert response.status_code == 401
    assert response.json()["detail"]["message"] == "Wrong email or password."
    assert "field" not in response.json()["detail"]


def test_ac006_wrong_email_and_wrong_password_give_the_identical_response(
    client: TestClient, db_session: Session
) -> None:
    """NFR-004: the message must not reveal which of the two fields was wrong, so an
    unregistered email and a registered one with the wrong password must look alike."""
    email = _email()
    ensure_user(db_session, email=email, password=secrets.token_urlsafe(16), role=USER_ROLE)

    wrong_email = client.post(
        "/auth/login", json={"email": _email(), "password": secrets.token_urlsafe(16)}
    )
    wrong_password = client.post(
        "/auth/login", json={"email": email, "password": secrets.token_urlsafe(16)}
    )

    assert wrong_email.status_code == wrong_password.status_code == 401
    assert wrong_email.json() == wrong_password.json()
