"""Password hashing with Argon2id (OWASP first choice) plus an optional pepper."""

import hashlib
import hmac
import re

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from flask import current_app

_hasher = PasswordHasher(time_cost=3, memory_cost=64 * 1024, parallelism=4)
# Checked when the email is unknown, so a wrong email takes as long as a wrong password.
_DUMMY_HASH = _hasher.hash("timing-equaliser")



def use_fast_hashing() -> None:
    """Tests only: cheaper Argon2 parameters (production keeps the strong ones above)."""
    global _hasher, _DUMMY_HASH
    _hasher = PasswordHasher(time_cost=1, memory_cost=8 * 1024, parallelism=1)
    _DUMMY_HASH = _hasher.hash("timing-equaliser")


PASSWORD_RULES = [
    (lambda p: len(p) >= 8, "At least 8 characters"),
    (lambda p: re.search(r"[a-z]", p), "One lowercase letter"),
    (lambda p: re.search(r"[A-Z]", p), "One uppercase letter"),
    (lambda p: re.search(r"\d", p), "One number"),
]


def password_problem(password: str) -> str | None:
    """The same rule as the frontend's `PASSWORD_RULES`."""
    if len(password) > 128:
        return "Use at most 128 characters."
    for test, message in PASSWORD_RULES:
        if not test(password):
            return f"Password needs: {message.lower()}."
    return None


def _peppered(password: str) -> str:
    pepper = current_app.config.get("PASSWORD_PEPPER") or ""
    if not pepper:
        return password
    return hmac.new(pepper.encode(), password.encode(), hashlib.sha256).hexdigest()


def hash_password(password: str) -> str:
    return _hasher.hash(_peppered(password))


def verify_password(stored_hash: str | None, password: str) -> bool:
    if not stored_hash:
        try:
            _hasher.verify(_DUMMY_HASH, password)
        except VerificationError:
            pass
        return False
    try:
        return _hasher.verify(stored_hash, _peppered(password))
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def needs_rehash(stored_hash: str) -> bool:
    return _hasher.check_needs_rehash(stored_hash)
