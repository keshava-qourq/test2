"""Registration: create an account with email and password, sign it in.

Separate from app/auth.py (login, the signed-in-user dependency, password hashing) so a
new account and signing one in stay in their own modules; app/auth.py's helpers are
reused here (find_user, ensure_user, issue_token).
"""

from datetime import UTC, datetime
from typing import Annotated

from email_validator import EmailNotValidError, validate_email
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, current_session, ensure_user, find_user, issue_token
from app.database import get_db
from app.errors import EMAIL_ALREADY_REGISTERED, INVALID_EMAIL, INVALID_PASSWORD
from app.mailer import send_confirmation_email
from app.models import UserSession
from app.schemas import RegisterRequest, RegisterResponse

router = APIRouter(prefix="/auth", tags=["Auth"])

# AC-003 / NFR-002: the stated minimum requirement, and the length errors.py's
# INVALID_PASSWORD message describes.
MIN_PASSWORD_LENGTH = 8


@router.post(
    "/register",
    response_model=RegisterResponse,
    responses={
        EMAIL_ALREADY_REGISTERED.status_code: EMAIL_ALREADY_REGISTERED.response(),
        INVALID_EMAIL.status_code: {
            "description": (
                "Invalid email format, or a password that does not meet the minimum "
                "requirements. The error names the field (`email` or `password`)."
            ),
        },
    },
)
def register(
    body: RegisterRequest, session: Annotated[Session, Depends(get_db)]
) -> RegisterResponse:
    try:
        normalized = validate_email(body.email, check_deliverability=False).normalized
    except EmailNotValidError:
        raise INVALID_EMAIL("email") from None

    if len(body.password) < MIN_PASSWORD_LENGTH:
        raise INVALID_PASSWORD("password")

    if find_user(session, normalized) is not None:
        raise EMAIL_ALREADY_REGISTERED()

    ensure_user(session, email=normalized, password=body.password, role=USER_ROLE)
    session.commit()

    user = find_user(session, normalized)
    assert user is not None  # just created, inside the same session
    send_confirmation_email(user.email)

    token = issue_token(session, user)
    session.commit()

    return RegisterResponse(token=token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    record: Annotated[UserSession, Depends(current_session)],
    session: Annotated[Session, Depends(get_db)],
) -> None:
    # AC-007: revoke the session row server-side so the bearer token can no longer be
    # used to sign in or reach notes.
    record.revoked_at = datetime.now(UTC)
    session.commit()
    return None
