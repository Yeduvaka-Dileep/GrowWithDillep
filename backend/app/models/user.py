"""Identity: users (personal data encrypted), Google identities, sessions and one-use tokens."""

import json
from datetime import datetime

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core import crypto
from app.core.clock import utcnow
from app.extensions import db

from .types import Json, UtcDateTime

EMPTY_PROFILE = {
    "learnerType": None, "qualification": None, "state": None, "city": None,
    "targetExam": None, "interests": [], "avatarUrl": None, "onboardedAt": None,
}

ROLE_PERMISSIONS: dict[str, list[str]] = {
    "owner": [
        "content.view", "content.write", "site.write", "products.write", "access.grant",
        "users.view", "users.manage", "orders.view", "orders.refund", "admins.manage",
        "reports.export", "resources.manage",
    ],
    "co_admin": [
        "content.view", "content.write", "site.write", "access.grant", "users.view",
        "orders.view", "reports.export", "resources.manage",
    ],
    "editor": ["content.view", "content.write", "site.write"],
    "support": ["content.view", "access.grant", "users.view", "orders.view"],
    "finance": ["products.write", "users.view", "orders.view", "orders.refund"],
}
ADMIN_ROLES = tuple(ROLE_PERMISSIONS)


def normalize_email(email: str) -> str:
    return email.strip().lower()


class User(db.Model):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    # Personal data: AES-256-GCM ciphertext; email also has a blind index for lookups.
    email_enc: Mapped[str] = mapped_column(Text)
    email_bidx: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name_enc: Mapped[str] = mapped_column(Text)
    phone_enc: Mapped[str | None] = mapped_column(Text)
    profile_enc: Mapped[str | None] = mapped_column(Text)
    email_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    password_hash: Mapped[str | None] = mapped_column(String(255))
    admin_role: Mapped[str | None] = mapped_column(String(20), index=True)
    status: Mapped[str] = mapped_column(String(10), default="active")
    blocked_reason: Mapped[str | None] = mapped_column(Text)
    referred_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    # Invite code (refer a friend), e.g. PRIYA7K2Q: derived from first name + id, stored for lookup.
    referral_code: Mapped[str | None] = mapped_column(String(20), unique=True, index=True)
    token_version: Mapped[int] = mapped_column(Integer, default=1)
    totp_secret_enc: Mapped[str | None] = mapped_column(Text)
    totp_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    recovery_hashes: Mapped[list] = mapped_column(Json, default=list)
    failed_logins: Mapped[int] = mapped_column(Integer, default=0)
    locked_until: Mapped[datetime | None] = mapped_column(UtcDateTime)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    last_active_at: Mapped[datetime | None] = mapped_column(UtcDateTime)

    # --- encrypted fields -------------------------------------------------------------------
    def _aad(self, column: str) -> str:
        return f"users.{column}"

    @property
    def email(self) -> str:
        return crypto.decrypt(self.email_enc, self._aad("email"))

    @email.setter
    def email(self, value: str) -> None:
        value = normalize_email(value)
        self.email_enc = crypto.encrypt(value, self._aad("email"))
        self.email_bidx = email_index(value)

    @property
    def name(self) -> str:
        return crypto.decrypt(self.name_enc, self._aad("name"))

    @name.setter
    def name(self, value: str) -> None:
        self.name_enc = crypto.encrypt(value.strip(), self._aad("name"))

    @property
    def phone(self) -> str | None:
        return crypto.decrypt(self.phone_enc, self._aad("phone"))

    @phone.setter
    def phone(self, value: str | None) -> None:
        self.phone_enc = crypto.encrypt(value, self._aad("phone")) if value else None

    @property
    def profile(self) -> dict:
        raw = crypto.decrypt(self.profile_enc, self._aad("profile"))
        return {**EMPTY_PROFILE, **(json.loads(raw) if raw else {})}

    @profile.setter
    def profile(self, value: dict) -> None:
        merged = {**EMPTY_PROFILE, **value}
        self.profile_enc = crypto.encrypt(json.dumps(merged), self._aad("profile"))

    @property
    def totp_secret(self) -> str | None:
        return crypto.decrypt(self.totp_secret_enc, self._aad("totp"))

    @totp_secret.setter
    def totp_secret(self, value: str | None) -> None:
        self.totp_secret_enc = crypto.encrypt(value, self._aad("totp")) if value else None

    # --- roles ------------------------------------------------------------------------------
    @property
    def permissions(self) -> list[str]:
        return list(ROLE_PERMISSIONS.get(self.admin_role or "", []))

    def can(self, permission: str) -> bool:
        return permission in self.permissions

    @property
    def is_staff(self) -> bool:
        return bool(self.admin_role)


def make_referral_code(user_id: str, name: str) -> str:
    """Same algorithm as the frontend's `referralCode` (auth/utils.ts)."""
    first = (name.split() or [""])[0]
    letters = "".join(ch for ch in first if ch.isascii() and ch.isalpha())[:6].upper() or "FRIEND"
    value = 7
    for ch in user_id:
        value = (value * 31 + ord(ch)) % 1_679_616
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    encoded = ""
    while True:
        value, rest = divmod(value, 36)
        encoded = digits[rest] + encoded
        if value == 0:
            break
    return letters + encoded.upper().rjust(4, "0")


def email_index(email: str) -> str:
    return crypto.blind_index(normalize_email(email), "email")


class OAuthIdentity(db.Model):
    """A Google account linked to a user, identified by Google's stable `sub` (never the email)."""

    __tablename__ = "oauth_identities"
    __table_args__ = (UniqueConstraint("provider", "subject"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    provider: Mapped[str] = mapped_column(String(20))
    subject: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class AuthSession(db.Model):
    """One signed-in device. The refresh token rotates on every use (see RefreshToken)."""

    __tablename__ = "auth_sessions"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    device: Mapped[str] = mapped_column(String(255), default="")
    ip_hash: Mapped[str] = mapped_column(String(64), default="")
    method: Mapped[str] = mapped_column(String(20), default="password")
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    last_seen_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    expires_at: Mapped[datetime] = mapped_column(UtcDateTime)
    revoked_at: Mapped[datetime | None] = mapped_column(UtcDateTime)


class RefreshToken(db.Model):
    """Stored as a SHA-256 hash. A used token presented again = theft: the session is revoked."""

    __tablename__ = "refresh_tokens"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    session_id: Mapped[str] = mapped_column(
        ForeignKey("auth_sessions.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    used_at: Mapped[datetime | None] = mapped_column(UtcDateTime)


class OneTimeToken(db.Model):
    """Email verification, password reset, staff 2FA challenge and the Google sign-in handoff."""

    __tablename__ = "one_time_tokens"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    purpose: Mapped[str] = mapped_column(String(30), index=True)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    data: Mapped[dict] = mapped_column(Json, default=dict)
    expires_at: Mapped[datetime] = mapped_column(UtcDateTime)
    used_at: Mapped[datetime | None] = mapped_column(UtcDateTime)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
