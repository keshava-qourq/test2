"""Confirmation emails: sent on registration, never allowed to block it.

A deployed app sets SENDGRID_API_KEY and MAIL_FROM_ADDRESS; without either (local runs,
tests) sending is skipped, so the test suite and a fresh clone never need a real mail
provider. A provider error is swallowed the same way: registering an account must not
fail because an email could not be sent.
"""

import logging
import os

logger = logging.getLogger(__name__)


def send_confirmation_email(to_email: str) -> bool:
    """Send the new account its confirmation email. True when a send was attempted."""
    api_key = os.getenv("SENDGRID_API_KEY")
    from_email = os.getenv("MAIL_FROM_ADDRESS")
    if not api_key or not from_email:
        logger.info("Confirmation email to %s skipped: mail is not configured.", to_email)
        return False
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail

        message = Mail(
            from_email=from_email,
            to_emails=to_email,
            subject="Confirm your account",
            html_content="<p>Thanks for registering. Your account is ready to use.</p>",
        )
        SendGridAPIClient(api_key).send(message)
    except Exception:  # pragma: no cover - a provider failure must not fail registration
        logger.exception("Confirmation email to %s could not be sent.", to_email)
    return True
