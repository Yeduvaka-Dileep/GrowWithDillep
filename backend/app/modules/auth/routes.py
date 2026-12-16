"""`/api/v1/auth/*`: sign-up and login with email + password or Google, sessions, email
verification, password reset and the staff 2FA step. See docs/api/auth.md."""

from datetime import timedelta
from urllib.parse import quote, urlencode

import pyotp
from flask import Blueprint, current_app, jsonify, redirect, request
from pydantic import Field

from app.core import mailer
from app.core.clock import utcnow
from app.core.errors import ApiError, Conflict, Unauthorized
from app.core.http import CamelModel, body
from app.core.ids import new_id
from app.core.passwords import hash_password, needs_rehash, password_problem, verify_password
from app.core.sealed import password_key, sealed_body
from app.core.tokens import random_token, sha256
from app.extensions import db, limiter
from app.models import OneTimeToken, User, email_index, make_referral_code
from app.serializers import session_user

from . import google, google_link
from .rules import ACCOUNT_BLOCKED, INVALID_CREDENTIALS, email_problem, normalize_phone
from .sessions import (
    clear_refresh_cookie, cookie_name, revoke_all, revoke_session, rotate, session_response,
    set_refresh_cookie, start_session,
)

bp = Blueprint("auth", __name__, url_prefix="/api/v1/auth")
LOCK_AFTER = 10
LOCK_MINUTES = 15
RESET_LINK_HOURS = 1


def safe_next(value: str | None, default: str = "/") -> str:
    """Only same-site paths (no open redirects)."""
    if not value or not value.startswith("/") or value.startswith("//") or "\\" in value:
        return default
    return value


def _one_time(purpose: str, user: User, hours: float, data: dict | None = None) -> str:
    token = random_token()
    db.session.add(OneTimeToken(token_hash=sha256(token), purpose=purpose, user_id=user.id,
                                data=data or {}, expires_at=utcnow() + timedelta(hours=hours)))
    return token


def _take_one_time(token: str, purpose: str) -> OneTimeToken | None:
    row = db.session.get(OneTimeToken, sha256(token or ""))
    if row is None or row.purpose != purpose or row.used_at or row.expires_at <= utcnow():
        return None
    row.used_at = utcnow()
    return row


def send_verification(user: User) -> None:
    token = _one_time("verify_email", user, 24)
    link = f"{current_app.config['SITE_URL']}/verify-email?token={token}"
    mailer.send_email(user.email, "Confirm your email",
                      f"Hi {user.name},\n\nConfirm your email address: {link}\n\n"
                      "The link works once, for 24 hours.", button=("Confirm email", link))


# --- password encryption --------------------------------------------------------------------

@bp.get("/password-key")
@limiter.limit("120 per minute")
def get_password_key():
    """The browser seals passwords with this before sending them (`app/core/sealed.py`)."""
    return jsonify(password_key())


# --- email + password ----------------------------------------------------------------------

class RegisterIn(CamelModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(max_length=254)
    phone: str
    password: str
    referral_code: str | None = None
    accept_terms: bool = True


@bp.post("/register")
@limiter.limit("10 per hour")
def register():
    data = sealed_body(RegisterIn)
    if not data.accept_terms:
        raise ApiError("Please accept the Terms and Privacy Policy.", fields={"acceptTerms": "Required"})
    if problem := email_problem(data.email):
        raise ApiError(problem, fields={"email": problem})
    phone = normalize_phone(data.phone)
    if not phone:
        raise ApiError("Enter a valid 10-digit mobile number.", fields={"phone": "Invalid"})
    if problem := password_problem(data.password):
        raise ApiError(problem, fields={"password": problem})
    if User.query.filter_by(email_bidx=email_index(data.email)).first():
        raise Conflict("An account with this email already exists. Try logging in.")
    user = User(id=new_id("usr"))
    user.email = data.email
    user.name = data.name
    user.phone = phone
    user.profile = {}
    user.password_hash = hash_password(data.password)
    user.referral_code = make_referral_code(user.id, user.name)
    if data.referral_code:
        inviter = User.query.filter_by(referral_code=data.referral_code.strip().upper()).first()
        user.referred_by = inviter.id if inviter else None
    db.session.add(user)
    db.session.flush()
    send_verification(user)
    return session_response(user, "password", status=201)


class LoginIn(CamelModel):
    email: str
    password: str = Field(max_length=128)


@bp.post("/login")
@limiter.limit("20 per minute; 200 per hour")
def login():
    data = sealed_body(LoginIn)
    user = User.query.filter_by(email_bidx=email_index(data.email)).first()
    now = utcnow()
    if user and user.locked_until and user.locked_until > now:
        raise ApiError("Too many attempts. Try again in 15 minutes.", status=429, code="locked")
    if not verify_password(user.password_hash if user else None, data.password):
        if user:
            user.failed_logins = (user.failed_logins or 0) + 1
            if user.failed_logins >= LOCK_AFTER:
                user.locked_until = now + timedelta(minutes=LOCK_MINUTES)
                user.failed_logins = 0
            db.session.commit()
        raise Unauthorized(INVALID_CREDENTIALS)
    # Checked only after the password matched, so it does not reveal which emails exist.
    if user.status != "active":
        raise ApiError(ACCOUNT_BLOCKED, status=403, code="restricted")
    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(data.password)
    if user.is_staff and user.totp_enabled:
        challenge = _one_time("login_2fa", user, 0.1)
        db.session.commit()
        return jsonify({"twoFactorRequired": True, "challengeId": challenge})
    google_link.connect_pending(user)
    return session_response(user, "password")


class TwoFactorIn(CamelModel):
    challenge_id: str
    code: str = Field(min_length=6, max_length=20)


@bp.post("/2fa/verify")
@limiter.limit("10 per minute")
def verify_two_factor():
    data = body(TwoFactorIn)
    row = db.session.get(OneTimeToken, sha256(data.challenge_id))
    if row is None or row.purpose != "login_2fa" or row.used_at or row.expires_at <= utcnow():
        raise Unauthorized("The sign-in step timed out. Please log in again.")
    user = db.session.get(User, row.user_id)
    code = data.code.replace(" ", "")
    ok = pyotp.TOTP(user.totp_secret).verify(code, valid_window=1)
    if not ok and sha256(code.upper()) in (user.recovery_hashes or []):
        user.recovery_hashes = [h for h in user.recovery_hashes if h != sha256(code.upper())]
        ok = True
    if not ok:
        raise ApiError("That code is not correct.", fields={"code": "Incorrect"})
    row.used_at = utcnow()
    google_link.connect_pending(user)
    return session_response(user, "password")


@bp.post("/refresh")
def refresh():
    _check_origin()
    token = request.cookies.get(cookie_name())
    result = rotate(token) if token else None
    if result is None:
        response = jsonify({"error": {"code": "unauthorized", "message": "Please log in."}})
        response.status_code = 401
        return clear_refresh_cookie(response)
    user, access, new_refresh = result
    response = jsonify({"user": session_user(user), "accessToken": access})
    return set_refresh_cookie(response, new_refresh, user)


@bp.post("/logout")
def logout():
    _check_origin()
    revoke_session(request.cookies.get(cookie_name()))
    return clear_refresh_cookie(jsonify({"ok": True}))


def _check_origin() -> None:
    """The refresh cookie is SameSite=Strict; the Origin check is a second CSRF guard."""
    origin = request.headers.get("Origin")
    site = current_app.config["SITE_URL"].rstrip("/")
    if origin and origin.rstrip("/") not in {site, request.host_url.rstrip("/")}:
        raise ApiError("Request refused.", status=403, code="bad_origin")


# --- email verification and password reset -------------------------------------------------

class TokenIn(CamelModel):
    token: str


@bp.post("/verify-email")
def verify_email():
    row = _take_one_time(body(TokenIn).token, "verify_email")
    if row is None:
        raise ApiError("This link has expired or was already used.")
    user = db.session.get(User, row.user_id)
    user.email_verified = True
    db.session.commit()
    return jsonify({"ok": True})


class ForgotIn(CamelModel):
    email: str


@bp.post("/forgot-password")
@limiter.limit("5 per hour")
def forgot_password():
    email = body(ForgotIn).email
    if not mailer.is_ready():
        # Checked before looking at the address, so it says nothing about accounts.
        raise ApiError("Password emails are not set up yet. Please contact support.",
                       status=503, code="email_not_configured")
    user = User.query.filter_by(email_bidx=email_index(email)).first()
    if user and user.status == "active":
        token = _one_time("reset_password", user, RESET_LINK_HOURS)
        db.session.commit()
        link = f"{current_app.config['SITE_URL']}/reset-password?token={token}"
        mailer.send_email(user.email, "Reset your password",
                          f"Hi {user.name},\n\nSet a new password: {link}\n\n"
                          "The link works once, for 1 hour. If you did not ask for it, ignore "
                          "this email.", button=("Set a new password", link))
    # Same answer either way, so emails cannot be discovered.
    return jsonify({"ok": True, "message": "If an account exists for this email, we sent a link."})


class ResetIn(CamelModel):
    token: str
    password: str


@bp.post("/reset-password")
@limiter.limit("10 per hour")
def reset_password():
    data = sealed_body(ResetIn)
    if problem := password_problem(data.password):
        raise ApiError(problem, fields={"password": problem})
    row = _take_one_time(data.token, "reset_password")
    if row is None:
        raise ApiError("This link has expired or was already used.")
    user = db.session.get(User, row.user_id)
    user.password_hash = hash_password(data.password)
    user.email_verified = True  # they proved they own the inbox
    user.token_version += 1
    revoke_all(user)
    # Other reset emails still in the inbox stop working too.
    OneTimeToken.query.filter_by(user_id=user.id, purpose="reset_password", used_at=None).update(
        {"used_at": utcnow()})
    db.session.commit()
    return jsonify({"ok": True})


# --- Google ---------------------------------------------------------------------------------

@bp.get("/google/start")
@limiter.limit("30 per minute")
def google_start():
    next_path = safe_next(request.args.get("next"), "/")
    if not google.is_configured():
        return redirect(_login_error("google_not_configured", next_path))
    url, state = google.authorization_url(next_path)
    return google.set_state_cookie(redirect(url), state)


@bp.get("/google/callback")
def google_callback():
    state = google.take_state(request.args.get("state", ""))
    if state is None:
        # Too old, already used, or started in another browser.
        return redirect(_login_error("google_expired", "/"))
    next_path = safe_next(state.get("next"), "/")
    if request.args.get("error") or not request.args.get("code"):
        if request.args.get("error") != "access_denied":
            current_app.logger.error("Google sign-in refused: %s", request.args.get("error"))
        return redirect(_login_error("google_cancelled", next_path))
    claims: dict = {}
    try:
        claims = google.exchange_code(request.args["code"], state["verifier"], state["nonce"])
        user, created = google.find_or_create_user(claims)
    except ApiError as err:
        db.session.rollback()
        code = err.code if err.code != "bad_request" else "google_failed"
        response = redirect(_login_error(code, next_path))
        if code == "link_requires_password":
            # The password login that follows connects this Google account.
            return google_link.remember(response, claims)
        return response
    if user.status != "active":
        db.session.rollback()
        return redirect(_login_error("restricted", next_path))
    if user.is_staff and user.totp_enabled:
        challenge = _one_time("login_2fa", user, 0.1)
        db.session.commit()
        return redirect(f"{_site()}/login?{urlencode({'challenge': challenge, 'next': next_path})}")
    if created and not next_path.startswith("/welcome"):
        # Google gives no mobile number or goals: new learners finish the goals step first.
        next_path = f"/welcome?{urlencode({'next': next_path})}"
    _access, refresh_token = start_session(user, "google")
    db.session.commit()
    response = redirect(f"{_site()}/auth/complete?{urlencode({'next': next_path})}")
    return set_refresh_cookie(response, refresh_token, user)


def _site() -> str:
    return current_app.config["SITE_URL"].rstrip("/")


def _login_error(code: str, next_path: str) -> str:
    return f"{_site()}/login?{urlencode({'error': code, 'next': next_path})}"
