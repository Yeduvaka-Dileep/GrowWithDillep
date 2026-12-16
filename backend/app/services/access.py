"""Granting, renewing, extending and revoking access (entitlements)."""

from datetime import datetime

from app.core.access import new_expiry
from app.core.clock import utcnow
from app.core.ids import new_id
from app.extensions import db
from app.models import Entitlement


def renewable(user_id: str, resource_id: str) -> Entitlement | None:
    """The user's non-revoked entitlement on exactly this resource (the one a renewal extends)."""
    return (Entitlement.query
            .filter_by(user_id=user_id, resource_id=resource_id, status="active")
            .order_by(Entitlement.expires_at.desc()).first())


def grant(*, user_id: str, resource: dict, product_name: str, source: str,
          validity_days: int | None, fixed_ends_at: datetime | None = None,
          order_id: str | None = None, granted_by: str | None = None,
          now: datetime | None = None) -> Entitlement:
    """Renew the existing entitlement (max(now, end) + validity) or create a new one.
    A revoked entitlement is never revived."""
    now = now or utcnow()
    existing = renewable(user_id, resource["id"])
    if existing:
        if existing.expires_at <= now:
            existing.starts_at = now
        existing.expires_at = new_expiry(current=existing.expires_at, validity_days=validity_days,
                                         fixed_ends_at=fixed_ends_at, now=now)
        existing.product_name = product_name
        existing.source = source
        existing.order_id = order_id
        existing.granted_by = granted_by
        return existing
    ent = Entitlement(
        id=new_id("ent"), user_id=user_id, resource_id=resource["id"],
        resource_type=resource["type"], resource_path=resource["path"], status="active",
        source=source, product_name=product_name, starts_at=now,
        expires_at=new_expiry(current=None, validity_days=validity_days,
                              fixed_ends_at=fixed_ends_at, now=now),
        order_id=order_id, granted_by=granted_by,
    )
    db.session.add(ent)
    return ent


def extend(ent: Entitlement, days: int, now: datetime | None = None) -> None:
    now = now or utcnow()
    if ent.expires_at <= now:
        ent.starts_at = now
    ent.expires_at = new_expiry(current=ent.expires_at, validity_days=days, fixed_ends_at=None,
                                now=now)


def adds_nothing(user_id: str, resource_id: str, validity_days: int | None,
                 fixed_ends_at: datetime | None, now: datetime) -> bool:
    """A fixed-date plan that would not move the current end date later."""
    existing = renewable(user_id, resource_id)
    if not existing or existing.expires_at <= now:
        return False
    nxt = new_expiry(current=existing.expires_at, validity_days=validity_days,
                     fixed_ends_at=fixed_ends_at, now=now)
    return nxt == existing.expires_at
