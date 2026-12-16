"""A short fingerprint of everything `/bootstrap` would return to this caller.

Open tabs ask for it every few seconds and reload the data only when it changed, so an admin's
change reaches every open page without a refresh. It must stay cheap: a few indexed lookups.
"""

import hashlib

from sqlalchemy import func, select

from app.extensions import db
from app.models import (
    AuditEntry, CartItem, Entitlement, ExamReminder, Order, Review, SavedDownload, SiteSetting,
    User, WishlistItem,
)


def _count(model, *where):
    return db.session.scalar(select(func.count()).select_from(model).where(*where))


def data_version(user: User | None) -> str:
    # Every admin change writes an activity log entry, so the newest entry covers them all.
    newest = db.session.scalar(
        select(AuditEntry.id).order_by(AuditEntry.at.desc(), AuditEntry.id.desc()).limit(1))
    parts = [newest, db.session.scalar(select(func.max(SiteSetting.updated_at)))]
    if user:
        # The learner's own changes on another device or tab.
        parts += [user.id, user.admin_role, user.profile_enc]
        parts += [_count(model, model.user_id == user.id)
                  for model in (Entitlement, CartItem, WishlistItem, SavedDownload, ExamReminder,
                                Review)]
        parts.append(_count(Order, Order.user_id == user.id, Order.status == "paid"))
    if user and user.is_staff:
        # What learners do shows up in the admin's lists.
        parts += [_count(User), _count(Order), _count(Order, Order.status == "paid"),
                  _count(Review), _count(CartItem), _count(WishlistItem), _count(ExamReminder),
                  _count(Entitlement)]
    return hashlib.sha256(repr(parts).encode()).hexdigest()[:16]
