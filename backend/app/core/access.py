"""The access decision (`can_access`) and the renewal rule. Mirrors the frontend's library utils,
which only drive badges: this is the copy that decides."""

import math
from datetime import datetime, timedelta

from app.models import Entitlement, User

from .clock import utcnow

EXPIRING_SOON_DAYS = 7


def days_until(when: datetime, now: datetime) -> int:
    return max(0, math.ceil((when - now).total_seconds() / 86400))


def is_active(ent: Entitlement, now: datetime) -> bool:
    return ent.status == "active" and ent.starts_at <= now < ent.expires_at


def entitlement_state(ent: Entitlement, now: datetime) -> str:
    if ent.status == "revoked":
        return "revoked"
    if now < ent.starts_at:
        return "scheduled"
    if now >= ent.expires_at:
        return "expired"
    return "expiring" if days_until(ent.expires_at, now) <= EXPIRING_SOON_DAYS else "active"


def new_expiry(*, current: datetime | None, validity_days: int | None,
               fixed_ends_at: datetime | None, now: datetime) -> datetime:
    """max(now, current expiry) + validity; a fixed end date never shortens access."""
    if fixed_ends_at:
        return max(fixed_ends_at, current) if current else fixed_ends_at
    base = max(now, current) if current else now
    return base + timedelta(days=validity_days or 0)


def compute_access(*, path: str, visibility: str, is_preview: bool, user: User | None,
                   entitlements: list[Entitlement], now: datetime | None = None) -> dict:
    now = now or utcnow()
    is_admin = bool(user and user.is_staff)
    if visibility == "hidden":
        return {"state": "admin", "canView": True} if is_admin else {"state": "hidden", "canView": False}
    if is_admin:
        return {"state": "admin", "canView": True}
    if visibility == "public":
        return {"state": "public", "canView": True}
    if is_preview:
        return {"state": "preview", "canView": True}
    if user is None:
        return {"state": "login_required", "canView": False}
    if visibility == "members":
        return {"state": "members", "canView": True}
    covering = [e for e in entitlements if e.user_id == user.id and path.startswith(e.resource_path)]
    active = [e for e in covering if is_active(e, now)]
    if active:
        expires = max(e.expires_at for e in active)
        left = days_until(expires, now)
        return {"state": "expiring" if left <= EXPIRING_SOON_DAYS else "owned", "canView": True,
                "expiresAt": expires, "daysLeft": left}
    lapsed = [e for e in covering if e.status == "active" and e.expires_at <= now]
    if lapsed:
        return {"state": "expired", "canView": False, "expiresAt": max(e.expires_at for e in lapsed)}
    return {"state": "locked", "canView": False}


def user_entitlements(user: User | None) -> list[Entitlement]:
    if user is None:
        return []
    return Entitlement.query.filter_by(user_id=user.id).all()
