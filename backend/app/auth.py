"""Sign-in: an email and a password in, a bearer token out.

Part of the scaffold's test kit, so the seed script, the signed-in test client and the
smoke check have a real login from the first commit. The frontend and the API are on
different origins once deployed, so the token travels in the response body and comes back
as `Authorization: Bearer <token>`, never as a cookie.

JWT_SECRET_KEY signs the tokens. Without it (local runs, tests) a random key is made per
process, so tokens stop working on restart: fine anywhere except a deployed app, where the
platform always sets it.
"""

import os
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any
from uuid import uuid4

import bcrypt
import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api_model import ApiModel
from app.database import get_db
from app.errors import INVALID_CREDENTIALS
from app.models import User, UserSession

ADMIN_ROLE = "admin"
USER_ROLE = "user"
TOKEN_LIFETIME = timedelta(hours=12)
# AC-008 / NFR-003: the configured expiry period. A session inactive longer than this is
# no longer valid, whatever its JWT's own (longer) expiry says.
SESSION_INACTIVITY_TIMEOUT = timedelta(minutes=int(os.getenv("SESSION_INACTIVITY_MINUTES", "30")))

_ALGORITHM = "HS256"
_SECRET = os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(32)
_bearer = HTTPBearer(auto_error=False)
# The users table may come from the approved data model, so its key is read, not assumed:
# an integer key is made by the database, a text key here.
_KEY_COLUMN = User.__mapper__.primary_key[0]
_KEY = User.__mapper__.get_property_by_column(_KEY_COLUMN).key

router = APIRouter(prefix="/auth", tags=["Auth"])


class LoginRequest(ApiModel):
    email: str
    password: str


class LoginResponse(ApiModel):
    # "token", not "access_token": one word reads the same in camelCase, and it is a name
    # the platform's smoke check looks for.
    token: str


class CurrentUser(ApiModel):
    id: str
    email: str
    role: str


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:  # not a bcrypt hash
        return False


def find_user(session: Session, email: str) -> User | None:
    return session.scalars(select(User).where(User.email == email)).first()


def ensure_user(session: Session, *, email: str, password: str, role: str) -> bool:
    """Create the user unless one with this email exists. True when it was created."""
    if find_user(session, email) is not None:
        return False
    values: dict[str, Any] = {
        "email": email,
        "password_hash": hash_password(password),
        "role": role,
    }
    if _KEY_COLUMN.type.python_type is str:
        values[_KEY] = str(uuid4())
    session.add(User(**values))
    session.flush()
    return True


def issue_token(session: Session, user: User) -> str:
    """Issue a bearer token, and the sessions row (AC-007, AC-008) behind it.

    The caller commits: this only adds and flushes, so it can take part in whatever
    transaction the route is already running.
    """
    now = datetime.now(UTC)
    jti = str(uuid4())
    session.add(
        UserSession(
            id=jti,
            user_id=str(getattr(user, _KEY)),
            created_at=now,
            last_active_at=now,
            revoked_at=None,
        )
    )
    session.flush()
    claims = {
        "sub": str(getattr(user, _KEY)),
        "jti": jti,
        "role": user.role,
        "iat": now,
        "exp": now + TOKEN_LIFETIME,
    }
    return jwt.encode(claims, _SECRET, algorithm=_ALGORITHM)


def _refused() -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "Sign in first.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def current_session(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> UserSession:
    """The sessions row behind the bearer token.

    AC-007 (revoked at sign-out) and AC-008 (invalid once inactive beyond
    SESSION_INACTIVITY_TIMEOUT) are both enforced here, so every route that reaches
    notes through `current_user`, and `/auth/logout` itself, share one place that
    decides a token is still good. A session still good has its activity bumped.
    """
    if credentials is None:
        raise _refused()
    try:
        claims = jwt.decode(credentials.credentials, _SECRET, algorithms=[_ALGORITHM])
        jti = claims["jti"]
    except (jwt.PyJWTError, KeyError):
        raise _refused() from None
    record = session.get(UserSession, jti)
    if record is None or record.revoked_at is not None:
        raise _refused()
    now = datetime.now(UTC)
    last_active = record.last_active_at
    if last_active.tzinfo is None:
        last_active = last_active.replace(tzinfo=UTC)
    if now - last_active > SESSION_INACTIVITY_TIMEOUT:
        raise _refused()
    record.last_active_at = now
    session.commit()
    return record


def current_user(
    record: Annotated[UserSession, Depends(current_session)],
    session: Annotated[Session, Depends(get_db)],
) -> User:
    """The signed-in user. Add `Depends(current_user)` to any route that needs one."""
    user = session.get(User, record.user_id)
    if user is None:
        raise _refused()
    return user


@router.post(
    "/login",
    response_model=LoginResponse,
    responses={INVALID_CREDENTIALS.status_code: INVALID_CREDENTIALS.response()},
)
def login(body: LoginRequest, session: Annotated[Session, Depends(get_db)]) -> LoginResponse:
    # AC-006 / NFR-004: the same error, whether the email does not exist or the
    # password does not match it, so the response never reveals which was wrong.
    user = find_user(session, body.email.strip())
    if user is None or not verify_password(body.password, user.password_hash or ""):
        raise INVALID_CREDENTIALS()
    token = issue_token(session, user)
    session.commit()
    return LoginResponse(token=token)


@router.get("/me")
def me(user: Annotated[User, Depends(current_user)]) -> CurrentUser:
    return CurrentUser(id=str(getattr(user, _KEY)), email=user.email, role=user.role)
