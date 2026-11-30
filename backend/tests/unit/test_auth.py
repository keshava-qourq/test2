"""POST /auth/login: AC-005, AC-006. POST /auth/logout and session expiry: AC-007, AC-008.

`client` and `db_session` (tests/conftest.py) share one rolled-back transaction, so a
user this test creates through `ensure_user` is visible to the route under `client`.
"""

import secrets
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import SESSION_INACTIVITY_TIMEOUT, USER_ROLE, ensure_user
from app.models import UserSession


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


def _jti(token: str) -> str:
    return str(jwt.decode(token, options={"verify_signature": False})["jti"])


def test_ac007_sign_out_ends_the_session(client: TestClient, db_session: Session) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    login = client.post("/auth/login", json={"email": email, "password": pw})
    tok = login.json()["token"]
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"}).status_code == 200

    logout = client.post("/auth/logout", headers={"Authorization": f"Bearer {tok}"})
    assert logout.status_code == 204

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 401


def test_ac007_sign_out_requires_a_session(client: TestClient) -> None:
    response = client.post("/auth/logout")

    assert response.status_code == 401


def test_ac008_session_inactive_beyond_expiry_is_refused(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    login = client.post("/auth/login", json={"email": email, "password": pw})
    tok = login.json()["token"]
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"}).status_code == 200

    record = db_session.get(UserSession, _jti(tok))
    assert record is not None
    record.last_active_at = datetime.now(UTC) - SESSION_INACTIVITY_TIMEOUT - timedelta(minutes=1)
    db_session.commit()

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 401


def test_ac008_activity_within_the_window_keeps_the_session_valid(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    login = client.post("/auth/login", json={"email": email, "password": pw})
    tok = login.json()["token"]

    record = db_session.get(UserSession, _jti(tok))
    assert record is not None
    record.last_active_at = datetime.now(UTC) - SESSION_INACTIVITY_TIMEOUT + timedelta(minutes=1)
    db_session.commit()

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200
