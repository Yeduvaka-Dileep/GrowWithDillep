"""Offer codes: the checks behind "Apply" and the amount charged (mirrors checkout/utils.ts)."""

import math
import re
from dataclasses import dataclass, field
from datetime import datetime

from app.models import Coupon, CouponRedemption

INVALID_CODE = "This code is not valid."
NOT_THIS_PLAN = "This code does not apply to this plan."


def normalize_code(code: str) -> str:
    return re.sub(r"\s+", "", code or "").upper()


def redeemed_by(coupon_id: str) -> list[str]:
    return [r.user_id for r in CouponRedemption.query.filter_by(coupon_id=coupon_id).all()]


def discount_for(coupon: Coupon, amount: int) -> int:
    raw = math.floor(amount * coupon.value / 100 + 0.5) if coupon.discount_type == "percent" \
        else coupon.value
    return min(max(raw, 0), amount)


@dataclass
class Check:
    ok: bool
    reason: str = ""
    coupon: Coupon | None = None
    discount: int = 0
    per_line: list[int] = field(default_factory=list)


def evaluate(coupon: Coupon | None, *, user_id: str, product_id: str, amount: int,
             now: datetime, used_by: list[str] | None = None) -> Check:
    if coupon is None or not coupon.is_active:
        return Check(False, INVALID_CODE)
    if coupon.user_ids and user_id not in coupon.user_ids:
        return Check(False, INVALID_CODE)
    if coupon.starts_at and now < coupon.starts_at:
        return Check(False, "This offer has not started yet.")
    if coupon.ends_at and now >= coupon.ends_at:
        return Check(False, "This offer has ended.")
    used_by = redeemed_by(coupon.id) if used_by is None else used_by
    if user_id in used_by:
        return Check(False, "You have already used this code.")
    if coupon.max_redemptions is not None and len(used_by) >= coupon.max_redemptions:
        return Check(False, "This offer has been fully used.")
    if coupon.product_ids and product_id not in coupon.product_ids:
        return Check(False, NOT_THIS_PLAN)
    return Check(True, coupon=coupon, discount=discount_for(coupon, amount))


def evaluate_cart(coupon: Coupon | None, *, user_id: str, lines: list[tuple[str, int]],
                  now: datetime) -> Check:
    """Percent: every eligible line. Flat: once, on the most expensive eligible line."""
    used_by = redeemed_by(coupon.id) if coupon else []
    checks = [evaluate(coupon, user_id=user_id, product_id=pid, amount=amt, now=now,
                       used_by=used_by) for pid, amt in lines]
    if coupon is None or not any(c.ok for c in checks):
        failed = next((c for c in checks if not c.ok), None)
        reason = failed.reason if failed else INVALID_CODE
        if reason == NOT_THIS_PLAN:
            reason = "This code does not apply to the plans in your cart."
        return Check(False, reason)
    per_line = [c.discount if c.ok else 0 for c in checks]
    if coupon.discount_type == "flat":
        best = max((i for i, c in enumerate(checks) if c.ok), key=lambda i: lines[i][1])
        per_line = [d if i == best else 0 for i, d in enumerate(per_line)]
    return Check(True, coupon=coupon, discount=sum(per_line), per_line=per_line)


def find(code: str) -> Coupon | None:
    return Coupon.query.filter_by(code=normalize_code(code)).first()
