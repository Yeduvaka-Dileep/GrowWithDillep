"""Who is calling: access-token check, guards for routes, and permission checks.

Guards are the real security (the frontend's are UX only). Every request re-checks the session,
the account status and the token version, so a revoked session, restriction or role change
takes effect at once.
"""

from functools import wraps

import jwt
from flask import request

from app.extensions import db
from app.models import AuthSession, User

from .clock import utcnow
from .errors import Forbidden, NotFound, Unauthorized
from .tokens import decode_access_token


def _bearer() -> str | None:
    header = request.headers.get("Authorization", "")
    if header.lower().startswith("bearer "):
        return header[7:].strip() or None
    return None


def load_current_user() -> User | None:
    """Resolve the caller from `Authorization: Bearer …`; `None` for visitors."""
    cache = request.environ
    if "app.user" in cache:
        return cache["app.user"]
    cache["app.user"] = None
    cache["app.session_id"] = None
    token = _bearer()
    if not token:
        return None
    try:
        claims = decode_access_token(token)
    except jwt.PyJWTError as err:
        raise Unauthorized("Your session has ended. Please log in again.") from err
    session = db.session.get(AuthSession, claims["sid"])
    user = db.session.get(User, claims["sub"])
    now = utcnow()
    if (
        session is None or session.revoked_at is not None or session.expires_at <= now
        or user is None or user.status != "active" or claims.get("ver") != user.token_version
    ):
        raise Unauthorized("Your session has ended. Please log in again.")
    cache["app.user"] = user
    cache["app.session_id"] = session.id
    return user


def current_session_id() -> str | None:
    load_current_user()
    return request.environ.get("app.session_id")


def current_user() -> User:
    user = load_current_user()
    if user is None:
        raise Unauthorized("Please log in to continue.")
    return user


def optional_user() -> User | None:
    """For pages that work signed in or not: `None` only when no token was sent. An expired token is
    a 401 (the browser renews it and asks again); answering as if to a visitor would show a
    signed-in learner a page without their courses and goals."""
    return load_current_user()


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        current_user()
        return fn(*args, **kwargs)

    return wrapper


def staff_required(fn):
    """Admin area: non-staff get a 404, like the frontend (the admin area is not advertised)."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not current_user().is_staff:
            raise NotFound()
        return fn(*args, **kwargs)

    return wrapper


def permission_required(*permissions: str):
    """Staff with ANY of the given permissions."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = current_user()
            if not user.is_staff:
                raise NotFound()
            if not any(user.can(p) for p in permissions):
                raise Forbidden()
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def require(user: User, permission: str, message: str | None = None) -> None:
    if not user.can(permission):
        raise Forbidden(message or "You do not have permission to do this.")
