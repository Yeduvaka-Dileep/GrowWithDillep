"""Connecting Google to an account that was made with a password.

When someone signs in with a Google account whose email belongs to a password account that never
confirmed its email, Google is not connected at once (the password account could be someone else's).
The browser keeps a one-time note for 15 minutes; logging in with that account's password proves
both are the same person, and Google is connected from then on.
"""

from datetime import timedelta

from flask import Response, current_app, request

from app.core.clock import utcnow
from app.core.tokens import random_token, sha256
from app.extensions import db
from app.models import OAuthIdentity, OneTimeToken, User, email_index

COOKIE = "g_link"
PATH = "/api/v1/auth"
PURPOSE = "google_link"
MINUTES = 15


def remember(response: Response, claims: dict) -> Response:
    user = User.query.filter_by(email_bidx=email_index(claims["email"])).first()
    if user is None:
        return response
    token = random_token()
    db.session.add(OneTimeToken(token_hash=sha256(token), purpose=PURPOSE, user_id=user.id,
                                data={"sub": claims["sub"]},
                                expires_at=utcnow() + timedelta(minutes=MINUTES)))
    db.session.commit()
    response.set_cookie(COOKIE, token, max_age=MINUTES * 60, httponly=True, path=PATH,
                        secure=current_app.config["COOKIE_SECURE"], samesite="Strict")
    return response


def connect_pending(user: User) -> bool:
    """After a password login: connect the Google account this browser tried just before."""
    token = request.cookies.get(COOKIE)
    row = db.session.get(OneTimeToken, sha256(token)) if token else None
    if (row is None or row.purpose != PURPOSE or row.used_at or row.expires_at <= utcnow()
            or row.user_id != user.id):
        return False
    row.used_at = utcnow()
    subject = row.data["sub"]
    if not OAuthIdentity.query.filter_by(provider="google", subject=subject).first():
        db.session.add(OAuthIdentity(user_id=user.id, provider="google", subject=subject))
    # Google confirmed that this person owns the email address.
    user.email_verified = True
    return True
