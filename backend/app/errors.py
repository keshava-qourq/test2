"""Error codes the API raises on purpose: one constant per error an endpoint can return.

Each constant carries the HTTP status and a short message, and is callable to produce the
`HTTPException` a route raises. The same constant documents the error in the route's
`responses=` so the OpenAPI document that the frontend's client is generated from carries
it too.
"""

from fastapi import HTTPException, status


class ErrorCode:
    """An HTTP status and message; call it (with an optional field name) to raise it."""

    def __init__(self, status_code: int, message: str) -> None:
        self.status_code = status_code
        self.message = message

    def __call__(self, field: str | None = None) -> HTTPException:
        detail: dict[str, str] = {"message": self.message}
        if field is not None:
            detail["field"] = field
        return HTTPException(self.status_code, detail)

    def response(self) -> dict[str, str]:
        """This error's entry for a route's OpenAPI `responses=`."""
        return {"description": self.message}


EMAIL_ALREADY_REGISTERED = ErrorCode(
    status.HTTP_409_CONFLICT,
    "This email address is already registered.",
)

INVALID_EMAIL = ErrorCode(
    status.HTTP_422_UNPROCESSABLE_ENTITY,
    "Enter a valid email address.",
)

INVALID_PASSWORD = ErrorCode(
    status.HTTP_422_UNPROCESSABLE_ENTITY,
    "Password must be at least 8 characters long.",
)

# AC-006 / NFR-004: one message for "no such email" and "wrong password" alike, so a
# failed sign-in never tells which of the two was the problem.
INVALID_CREDENTIALS = ErrorCode(
    status.HTTP_401_UNAUTHORIZED,
    "Wrong email or password.",
)

# AC-010 / NFR-005: a note that does not exist and a note owned by someone else are
# answered identically, so a direct reference to another user's note never confirms
# that the note exists.
NOTE_NOT_FOUND = ErrorCode(
    status.HTTP_404_NOT_FOUND,
    "Note not found.",
)

# AC-031: removing a tag that is not currently attached to the note (whether the tag
# does not exist at all, or simply is not one of this note's tags) is refused the same
# way, so this never confirms another user's tag by its id.
TAG_NOT_FOUND = ErrorCode(
    status.HTTP_404_NOT_FOUND,
    "Tag not found on this note.",
)
