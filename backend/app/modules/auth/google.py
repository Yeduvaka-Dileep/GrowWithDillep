"""Sign in with Google: OpenID Connect Authorization Code flow with PKCE, done on the server.

The browser never holds a Google token. Accounts are matched by Google's stable `sub`; linking to
an existing account by email happens only when that email is verified (stops pre-hijacking).
"""

import base64
import hashlib
import secrets
from datetime import timedelta
from urllib.parse import urlencode

import jwt
import requests
from flask import Response, current_app, request

from app.core.clock import utcnow
from app.core.errors import ApiError
from app.core.ids import new_id
from app.core.tokens import sha256
from app.extensions import db
from app.models import OAuthIdentity, OneTimeToken, User, email_index, make_referral_code

AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"
JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"
ISSUERS = ("https://accounts.google.com", "accounts.google.com")
STATE_COOKIE = "g_state"
STATE_MINUTES = 10
_jwks_client: jwt.PyJWKClient | None = None


def is_configured() -> bool:
    config = current_app.config
    return bool(config["GOOGLE_CLIENT_ID"] and config["GOOGLE_CLIENT_SECRET"])


def set_state_cookie(response: Response, state: str) -> Response:
    """Ties the sign-in to this browser, so a callback link made by someone else does nothing.
    `Lax`: the cookie must come along when Google sends the browser back."""
    response.set_cookie(STATE_COOKIE, state, max_age=STATE_MINUTES * 60, httponly=True,
                        path="/api/v1/auth/google", samesite="Lax",
                        secure=current_app.config["COOKIE_SECURE"])
    return response


def authorization_url(next_path: str) -> tuple[str, str]:
    """(Google's sign-in page, the state to keep in the browser)."""
    state = secrets.token_urlsafe(24)
    verifier = secrets.token_urlsafe(48)
    nonce = secrets.token_urlsafe(16)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=")
    db.session.add(OneTimeToken(
        token_hash=sha256(state), purpose="oauth_state",
        data={"verifier": verifier, "nonce": nonce, "next": next_path},
        expires_at=utcnow() + timedelta(minutes=STATE_MINUTES),
    ))
    db.session.commit()
    config = current_app.config
    url = AUTH_URL + "?" + urlencode({
        "client_id": config["GOOGLE_CLIENT_ID"], "redirect_uri": config["GOOGLE_REDIRECT_URI"],
        "response_type": "code", "scope": "openid email profile", "state": state,
        "nonce": nonce, "code_challenge": challenge.decode(), "code_challenge_method": "S256",
        "prompt": "select_account",
    })
    return url, state


def take_state(state: str) -> dict | None:
    if not state or not secrets.compare_digest(state.encode(),
                                               request.cookies.get(STATE_COOKIE, "").encode()):
        return None
    row = db.session.get(OneTimeToken, sha256(state))
    if row is None or row.purpose != "oauth_state" or row.used_at or row.expires_at <= utcnow():
        return None
    row.used_at = utcnow()
    db.session.commit()
    return row.data


def exchange_code(code: str, verifier: str, nonce: str) -> dict:
    config = current_app.config
    try:
        response = requests.post(TOKEN_URL, timeout=10, data={
            "code": code, "client_id": config["GOOGLE_CLIENT_ID"],
            "client_secret": config["GOOGLE_CLIENT_SECRET"],
            "redirect_uri": config["GOOGLE_REDIRECT_URI"], "grant_type": "authorization_code",
            "code_verifier": verifier,
        })
    except requests.RequestException:
        current_app.logger.exception("Google token endpoint unreachable")
        raise ApiError("Google sign-in did not work. Please try again.",
                       code="google_failed") from None
    if response.status_code != 200:
        # Usually a wrong client secret or a redirect URI that is not registered in Google Cloud.
        current_app.logger.error("Google token exchange failed: %s %s",
                                 response.status_code, response.text[:300])
        raise ApiError("Google sign-in did not work. Please try again.", code="google_failed")
    id_token = response.json().get("id_token", "")
    global _jwks_client
    try:
        _jwks_client = _jwks_client or jwt.PyJWKClient(JWKS_URL)
        key = _jwks_client.get_signing_key_from_jwt(id_token).key
        # leeway: a computer clock a little behind Google's would otherwise reject a fresh token.
        claims = jwt.decode(id_token, key, algorithms=["RS256"],
                            audience=config["GOOGLE_CLIENT_ID"], leeway=120,
                            options={"require": ["exp", "iss", "sub", "aud"]})
    except jwt.PyJWTError:
        current_app.logger.exception("Google id_token rejected")
        raise ApiError("Google sign-in could not be verified. Please try again.",
                       code="google_failed") from None
    if claims.get("iss") not in ISSUERS or claims.get("nonce") != nonce:
        raise ApiError("Google sign-in could not be verified. Please try again.",
                       code="google_failed")
    if not claims.get("email_verified"):
        raise ApiError("Your Google email is not verified. Use email and password.",
                       code="google_email_unverified")
    return claims


def check_credentials() -> tuple[bool, str]:
    """`flask check-google`: asks Google whether the client id and secret belong together. Google
    answers `invalid_client` for wrong ones and complains about the (fake) code for right ones."""
    config = current_app.config
    if not is_configured():
        return False, "GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is empty in backend/.env."
    try:
        response = requests.post(TOKEN_URL, timeout=10, data={
            "code": "check", "client_id": config["GOOGLE_CLIENT_ID"],
            "client_secret": config["GOOGLE_CLIENT_SECRET"],
            "redirect_uri": config["GOOGLE_REDIRECT_URI"], "grant_type": "authorization_code",
        })
        error = response.json().get("error", "")
    except (requests.RequestException, ValueError):
        return False, "Google could not be reached. Check the internet connection."
    if error == "invalid_grant":
        return True, "Google accepts the client id and secret."
    if error == "redirect_uri_mismatch":
        return False, "Google does not know this redirect address. Add it to the OAuth client."
    return False, f"Google refused the client id or secret ({error or response.status_code})."


def find_or_create_user(claims: dict) -> tuple[User, bool]:
    """Returns (user, created). Raises when linking is not allowed."""
    subject = claims["sub"]
    identity = OAuthIdentity.query.filter_by(provider="google", subject=subject).first()
    if identity:
        return db.session.get(User, identity.user_id), False
    email = claims["email"].strip().lower()
    user = User.query.filter_by(email_bidx=email_index(email)).first()
    if user:
        if not user.email_verified:
            raise ApiError(
                "An account with this email already exists. Log in with your password once to "
                "connect Google.", status=409, code="link_requires_password")
        db.session.add(OAuthIdentity(user_id=user.id, provider="google", subject=subject))
        return user, False
    user = User(id=new_id("usr"))
    user.email = email
    user.name = claims.get("name") or email.split("@")[0]
    user.email_verified = True
    user.profile = {"avatarUrl": claims.get("picture")}
    user.referral_code = make_referral_code(user.id, user.name)
    db.session.add(user)
    # Flush so the column defaults (status "active", token version, …) are filled in before the
    # caller checks the account and starts the session.
    db.session.flush()
    db.session.add(OAuthIdentity(user_id=user.id, provider="google", subject=subject))
    return user, True
