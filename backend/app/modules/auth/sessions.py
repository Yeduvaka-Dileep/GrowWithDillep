"""Sessions: create (with the device limit), rotate refresh tokens, revoke."""

from datetime import timedelta

from flask import Response, current_app, jsonify, request

from app.core.clock import utcnow
from app.core.ids import new_id
from app.core.tokens import issue_access_token, random_token, sha256
from app.extensions import db
from app.models import AuthSession, RefreshToken, User
from app.serializers import session_user


def cookie_name() -> str:
    return "__Host-rt" if current_app.config["COOKIE_SECURE"] else "rt"


def _session_length(user: User) -> timedelta:
    config = current_app.config
    if user.is_staff:
        return timedelta(hours=config["STAFF_SESSION_HOURS"])
    return timedelta(days=config["REFRESH_TOKEN_DAYS"])


def _enforce_device_limit(user: User) -> None:
    """Learners keep at most MAX_DEVICES sessions; the least recently used one is signed out."""
    if user.is_staff:
        return
    now = utcnow()
    active = (AuthSession.query
              .filter(AuthSession.user_id == user.id, AuthSession.revoked_at.is_(None),
                      AuthSession.expires_at > now)
              .order_by(AuthSession.last_seen_at.asc()).all())
    limit = current_app.config["MAX_DEVICES"]
    for session in active[: max(0, len(active) - limit + 1)]:
        session.revoked_at = now


def _new_refresh(session: AuthSession) -> str:
    token = random_token()
    db.session.add(RefreshToken(token_hash=sha256(token), session_id=session.id))
    return token


def _access_token(user: User, session: AuthSession) -> str:
    return issue_access_token(user_id=user.id, session_id=session.id,
                              token_version=user.token_version,
                              minutes=current_app.config["ACCESS_TOKEN_MINUTES"])


def start_session(user: User, method: str) -> tuple[str, str]:
    """Returns (access token, refresh token)."""
    _enforce_device_limit(user)
    now = utcnow()
    session = AuthSession(
        id=new_id("ses"), user_id=user.id, method=method,
        device=(request.headers.get("User-Agent") or "")[:255],
        ip_hash=sha256(request.remote_addr or ""), created_at=now, last_seen_at=now,
        expires_at=now + _session_length(user),
    )
    db.session.add(session)
    user.last_active_at = now
    user.failed_logins = 0
    user.locked_until = None
    refresh = _new_refresh(session)
    db.session.flush()
    return _access_token(user, session), refresh


def set_refresh_cookie(response: Response, token: str, user: User) -> Response:
    response.set_cookie(
        cookie_name(), token, max_age=int(_session_length(user).total_seconds()),
        httponly=True, secure=current_app.config["COOKIE_SECURE"], samesite="Strict", path="/",
    )
    return response


def clear_refresh_cookie(response: Response) -> Response:
    response.delete_cookie(cookie_name(), path="/")
    return response


def session_response(user: User, method: str, status: int = 200) -> Response:
    access, refresh = start_session(user, method)
    db.session.commit()
    response = jsonify({"user": session_user(user), "accessToken": access})
    response.status_code = status
    return set_refresh_cookie(response, refresh, user)


def rotate(refresh: str) -> tuple[User, str, str] | None:
    """Use a refresh token once. Reuse of a used token revokes the whole session (theft)."""
    now = utcnow()
    row = db.session.get(RefreshToken, sha256(refresh))
    if row is None:
        return None
    session = db.session.get(AuthSession, row.session_id)
    if session is None:
        return None
    if row.used_at is not None:
        # A token that was already exchanged came back: someone copied it. End the session.
        if (now - row.used_at).total_seconds() > 10:
            session.revoked_at = now
            db.session.commit()
            return None
    user = db.session.get(User, session.user_id)
    if (session.revoked_at is not None or session.expires_at <= now or user is None
            or user.status != "active"):
        return None
    row.used_at = row.used_at or now
    session.last_seen_at = now
    user.last_active_at = now
    new_refresh = _new_refresh(session)
    db.session.commit()
    return user, _access_token(user, session), new_refresh


def revoke_session(refresh: str | None) -> None:
    if not refresh:
        return
    row = db.session.get(RefreshToken, sha256(refresh))
    if row:
        session = db.session.get(AuthSession, row.session_id)
        if session and session.revoked_at is None:
            session.revoked_at = utcnow()
        db.session.commit()


def revoke_all(user: User, *, except_session: str | None = None) -> None:
    now = utcnow()
    for session in AuthSession.query.filter_by(user_id=user.id, revoked_at=None).all():
        if session.id != except_session:
            session.revoked_at = now
