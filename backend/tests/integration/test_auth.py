"""Sign-in, proved on the test database. Part of the scaffold's test kit.

The `auth_client` fixture (tests/conftest.py) signs in the same way, so a failure here
explains a failure in every test that uses it.
"""

import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.seed import seed


def test_a_signed_in_user_reads_their_profile(auth_client: TestClient) -> None:
    response = auth_client.get("/auth/me")

    assert response.status_code == 200
    assert response.json()["role"] == USER_ROLE


def test_without_a_token_the_profile_is_refused(client: TestClient) -> None:
    assert client.get("/auth/me").status_code == 401


def _email() -> str:
    """A new address per test: the database may already hold users the app seeded."""
    return f"kit-{uuid4().hex[:12]}@example.com"


def test_a_wrong_password_is_refused(client: TestClient, db_session: Session) -> None:
    email = _email()
    ensure_user(db_session, email=email, password=secrets.token_urlsafe(), role=USER_ROLE)

    response = client.post(
        "/auth/login", json={"email": email, "password": secrets.token_urlsafe()}
    )

    assert response.status_code == 401


def test_the_seed_makes_its_users_once(db_session: Session) -> None:
    settings = {
        "BOOTSTRAP_ADMIN_EMAIL": _email(),
        "BOOTSTRAP_ADMIN_PASSWORD": secrets.token_urlsafe(),
        "SMOKE_TEST_EMAIL": _email(),
        "SMOKE_TEST_PASSWORD": secrets.token_urlsafe(),
    }

    assert seed(db_session, settings) == 2
    assert seed(db_session, settings) == 0


def _error_message(response) -> str:
    """The error text of a refused sign-in, whatever shape `detail` takes."""
    body = response.json()
    detail = body.get("detail", body)
    if isinstance(detail, dict):
        return str(detail.get("message", detail))
    return str(detail)


def test_tc008_login_with_correct_credentials_returns_session_and_notes_access(
    client: TestClient, db_session: Session
) -> None:
    """AC-005: correct credentials sign the user in and the token reaches their notes list.

    `GET /notes` is not yet in the API spec this sprint builds (frontend/src/api/openapi.json
    lists only /auth/login, /auth/me, /auth/register and /health), so this second step cannot
    pass until that endpoint exists; it is written exactly as the case asks regardless.
    """
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login = client.post("/auth/login", json={"email": email, "password": pw})

    assert login.status_code == 200, login.text
    tok = login.json()["token"]
    assert isinstance(tok, str) and tok

    notes = client.get("/notes", headers={"Authorization": f"Bearer {tok}"})

    assert notes.status_code == 200, notes.text
    assert isinstance(notes.json(), list)


def test_tc010_login_with_wrong_password_is_refused_with_generic_error(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    response = client.post(
        "/auth/login", json={"email": email, "password": secrets.token_urlsafe(16)}
    )

    assert response.status_code == 401, response.text
    assert "token" not in response.json()

    message = _error_message(response).lower()
    for revealing in (
        "wrong password",
        "incorrect password",
        "invalid password",
        "password is incorrect",
        "password was wrong",
    ):
        assert revealing not in message, f"message reveals the password was wrong: {message!r}"


def test_tc011_login_with_unregistered_email_is_refused_with_same_generic_error(
    client: TestClient, db_session: Session
) -> None:
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    wrong_password_response = client.post(
        "/auth/login", json={"email": email, "password": secrets.token_urlsafe(16)}
    )
    assert wrong_password_response.status_code == 401, wrong_password_response.text

    unregistered_response = client.post("/auth/login", json={"email": _email(), "password": pw})

    assert unregistered_response.status_code == 401, unregistered_response.text
    assert unregistered_response.status_code == wrong_password_response.status_code
    assert "token" not in unregistered_response.json()

    wrong_password_message = _error_message(wrong_password_response)
    unregistered_message = _error_message(unregistered_response)
    assert unregistered_message == wrong_password_message, (
        "the generic error must read identically whether the email or the password was wrong"
    )

    lowered = unregistered_message.lower()
    for revealing in (
        "unknown email",
        "no account",
        "not registered",
        "no user found",
        "email not found",
        "user does not exist",
    ):
        assert revealing not in lowered, (
            f"message reveals the email was unknown: {unregistered_message!r}"
        )
