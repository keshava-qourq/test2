"""Sign-in, proved on the test database. Part of the scaffold's test kit.

The `auth_client` fixture (tests/conftest.py) signs in the same way, so a failure here
explains a failure in every test that uses it.
"""

import secrets
import time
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


def test_tc020_sign_out_immediately_revokes_the_session(
    client: TestClient, db_session: Session
) -> None:
    """AC-007: logging out ends the session so the same token no longer reaches notes.

    `/notes` is not in `frontend/src/api/openapi.json` (it lists only /auth/login,
    /auth/me, /auth/register, /auth/logout and /health), and the spec's own
    `/auth/logout` response is documented as 204, not the 200 the case expects; the
    test is written exactly as the case asks regardless.
    """
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login = client.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200, login.text
    tok = login.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    notes = client.get("/notes", headers=headers)
    assert notes.status_code == 200, notes.text

    logout = client.post("/auth/logout", headers=headers)
    assert logout.status_code == 200, logout.text

    after_logout = client.get("/notes", headers=headers)
    assert after_logout.status_code == 401, after_logout.text


def test_tc021_revoked_session_cannot_view_edit_or_delete_notes(
    client: TestClient, db_session: Session
) -> None:
    """AC-007: once signed out, the former session cannot read, update or delete notes.

    `/notes` and `/notes/{id}` are not in `frontend/src/api/openapi.json`; the test is
    written exactly as the case asks regardless.
    """
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login = client.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200, login.text
    tok = login.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    created = client.post("/notes", json={"title": "Shopping list"}, headers=headers)
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    logout = client.post("/auth/logout", headers=headers)
    assert logout.status_code == 200, logout.text

    patched = client.patch(
        f"/notes/{note_id}", json={"title": "Shopping list updated"}, headers=headers
    )
    assert patched.status_code == 401, patched.text

    deleted = client.delete(f"/notes/{note_id}", headers=headers)
    assert deleted.status_code == 401, deleted.text


def test_tc023_session_becomes_invalid_after_the_configured_inactivity_period(
    client: TestClient, db_session: Session
) -> None:
    """AC-008: a session idle beyond the configured 30-minute expiry is rejected.

    The case's own steps call for leaving the session idle for 31 real minutes with
    no calls in between, so this test literally sleeps that long; it is written
    exactly as the case asks. `/notes` is not in `frontend/src/api/openapi.json`.
    """
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login = client.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200, login.text
    tok = login.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    first = client.get("/notes", headers=headers)
    assert first.status_code == 200, first.text

    time.sleep(31 * 60)

    second = client.get("/notes", headers=headers)
    assert second.status_code == 401, second.text


def test_tc024_session_remains_valid_just_before_the_expiry_threshold(
    client: TestClient, db_session: Session
) -> None:
    """AC-008: a session idle for less than the configured 30-minute expiry stays valid.

    The case's own steps call for leaving the session idle for 29 real minutes, so this
    test literally sleeps that long; it is written exactly as the case asks. `/notes` is
    not in `frontend/src/api/openapi.json`.
    """
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login = client.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200, login.text
    tok = login.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    time.sleep(29 * 60)

    response = client.get("/notes", headers=headers)
    assert response.status_code == 200, response.text


def test_tc026_expired_session_cannot_edit_or_delete_notes(
    client: TestClient, db_session: Session
) -> None:
    """AC-008: once a session has been idle beyond the configured expiry, the expired
    token is rejected for updating and deleting notes, not only for viewing them.

    The case's own steps call for leaving the session idle for 31 real minutes with no
    calls in between, so this test literally sleeps that long; it is written exactly as
    the case asks. `/notes` and `/notes/{id}` are not in
    `frontend/src/api/openapi.json`.
    """
    email = _email()
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)

    login = client.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200, login.text
    tok = login.json()["token"]
    headers = {"Authorization": f"Bearer {tok}"}

    created = client.post("/notes", json={"title": "Shopping list"}, headers=headers)
    assert created.status_code == 201, created.text
    note_id = created.json()["id"]

    time.sleep(31 * 60)

    patched = client.patch(
        f"/notes/{note_id}", json={"title": "Shopping list updated"}, headers=headers
    )
    assert patched.status_code == 401, patched.text

    deleted = client.delete(f"/notes/{note_id}", headers=headers)
    assert deleted.status_code == 401, deleted.text
