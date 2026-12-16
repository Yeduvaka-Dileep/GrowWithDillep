"""Facts about a learner used by segments (bell messages) and reports."""

from app.core.access import is_active
from app.core.clock import utcnow
from app.models import Entitlement, User


def is_customer(user: User, now=None) -> bool:
    now = now or utcnow()
    return any(is_active(e, now) for e in Entitlement.query.filter_by(user_id=user.id).all())


def segment_reaches(segment: dict, user: User, customer: bool) -> bool:
    user_ids = segment.get("userIds") or []
    if user_ids:
        return user.id in user_ids
    who = segment.get("who", "everyone")
    if who == "customers" and not customer:
        return False
    if who == "non_customers" and customer:
        return False
    interests = segment.get("interests") or []
    mine = user.profile.get("interests") or []
    return not interests or any(i in mine for i in interests)
