"""Sign-up checks shared by email sign-up and profile edits."""

import re

INVALID_CREDENTIALS = "Incorrect email or password."
ACCOUNT_BLOCKED = (
    "This account has been restricted by the admin. Contact support if you think this is a mistake."
)
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
DISPOSABLE_DOMAINS = {
    "mailinator.com", "10minutemail.com", "guerrillamail.com", "tempmail.com", "yopmail.com",
    "trashmail.com", "sharklasers.com", "getnada.com", "dispostable.com", "temp-mail.org",
}


def normalize_phone(raw: str | None) -> str | None:
    """`+91 XXXXX XXXXX`, or None when it is not an Indian mobile number (frontend rule)."""
    if not raw:
        return None
    digits = re.sub(r"[\s\-()]", "", raw)
    digits = re.sub(r"^(\+91|91|0)(?=\d{10}$)", "", digits)
    if not re.fullmatch(r"[6-9]\d{9}", digits):
        return None
    return f"+91 {digits[:5]} {digits[5:]}"


def email_problem(email: str) -> str | None:
    email = email.strip().lower()
    if not EMAIL_RE.match(email) or len(email) > 254:
        return "Enter a valid email address."
    if email.rsplit("@", 1)[-1] in DISPOSABLE_DOMAINS:
        return "Please use your own email address, not a temporary one."
    return None
