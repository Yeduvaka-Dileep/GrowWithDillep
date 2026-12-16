"""`/api/v1/checkout/*` (paying), `/api/v1/admin/orders` (orders, refunds) and
`/api/v1/admin/offers` (coupon codes). See docs/api/checkout.md."""

import re

from flask import Blueprint, current_app, jsonify, request
from pydantic import Field

from app.core import payments
from app.core.audit import record
from app.core.auth import current_user, permission_required
from app.core.clock import iso, parse_iso, utcnow
from app.core.errors import ApiError, NotFound, Unprocessable
from app.core.http import CamelModel, body
from app.core.ids import new_id
from app.extensions import db, limiter
from app.models import Coupon, Entitlement, Order, Payment, User
from app.serializers import coupon, order
from app.services import coupons as coupon_service

from .service import DECLINED, build_lines, complete_payment, create_payment, fail_payment

bp = Blueprint("checkout", __name__, url_prefix="/api/v1")


def visible_coupons(user: User) -> list[dict]:
    """Offers this learner may see: listed at checkout, or made for them. Other people's use is
    reported only as a count (ids hidden)."""
    rows = Coupon.query.filter(Coupon.is_active.is_(True)).all()
    result = []
    for row in rows:
        mine = bool(row.user_ids) and user.id in row.user_ids
        if not (mine or (row.show_at_checkout and not row.user_ids)):
            continue
        used = coupon_service.redeemed_by(row.id)
        masked = [uid if uid == user.id else "other" for uid in used]
        data = coupon(row, masked)
        data["userIds"] = [user.id] if mine else []
        result.append(data)
    return result


@bp.get("/checkout/offers")
def offers():
    return jsonify(visible_coupons(current_user()))


class ValidateIn(CamelModel):
    code: str = Field(max_length=40)
    price_ids: list[str] = Field(min_length=1, max_length=10)


@bp.post("/checkout/coupons/validate")
@limiter.limit("30 per minute")
def validate_coupon():
    user = current_user()
    data = body(ValidateIn)
    lines, found = build_lines(user, data.price_ids, data.code)
    discounts = [line.discount for line in lines]
    total = sum(line.details.price.amount_paise for line in lines)
    used = coupon_service.redeemed_by(found.id)
    return jsonify({
        "ok": True, "coupon": coupon(found, [u if u == user.id else "other" for u in used]),
        "discountPaise": sum(discounts), "perLine": discounts,
        "totalPaise": total - sum(discounts),
    })


class OrderIn(CamelModel):
    price_ids: list[str] = Field(min_length=1, max_length=10)
    coupon_code: str | None = None


@bp.post("/checkout/orders")
@limiter.limit("20 per minute")
def start_payment():
    user = current_user()
    data = body(OrderIn)
    payment = create_payment(user, data.price_ids, data.coupon_code)
    config = current_app.config
    return jsonify({
        "paymentId": payment.id, "provider": payment.provider,
        "amountPaise": payment.amount_paise, "currency": "INR",
        "gatewayOrderId": payment.provider_order_id,
        "keyId": config["RAZORPAY_KEY_ID"] if payment.provider == "razorpay" else None,
    }), 201


class VerifyIn(CamelModel):
    payment_id: str
    gateway_payment_id: str | None = None
    signature: str | None = None
    simulate_failure: bool = False
    failed: bool = False


@bp.post("/checkout/verify")
@limiter.limit("30 per minute")
def verify_payment():
    user = current_user()
    data = body(VerifyIn)
    payment = db.session.get(Payment, data.payment_id)
    if payment is None or payment.user_id != user.id:
        raise NotFound("This payment does not exist.")
    if payment.status == "paid":
        return jsonify({"orders": [order(o) for o in Order.query.filter_by(payment_id=payment.id)]})
    if payment.provider == "free":
        orders = complete_payment(payment, f"free_{payment.id}")
    elif payment.provider == "mock":
        if data.simulate_failure or data.failed:
            fail_payment(payment)
            raise ApiError(DECLINED, status=402, code="payment_declined")
        orders = complete_payment(payment, payments.mock_payment_ref())
    else:
        if data.failed or not payments.verify_checkout_signature(
                payment.provider_order_id, data.gateway_payment_id or "", data.signature or ""):
            fail_payment(payment)
            raise ApiError(DECLINED, status=402, code="payment_declined")
        orders = complete_payment(payment, data.gateway_payment_id)
    return jsonify({"orders": [order(o) for o in orders]})


@bp.post("/checkout/webhooks/razorpay")
def razorpay_webhook():
    """Backup path: Razorpay tells us about captured / failed payments even if the browser closed."""
    if not payments.verify_webhook_signature(request.get_data(),
                                             request.headers.get("X-Razorpay-Signature", "")):
        raise ApiError("Bad signature.", status=400)
    event = request.get_json(silent=True) or {}
    entity = (event.get("payload", {}).get("payment", {}) or {}).get("entity", {})
    payment = Payment.query.filter_by(provider_order_id=entity.get("order_id")).first()
    if payment is None:
        return jsonify({"ok": True})
    if event.get("event") in ("payment.captured", "order.paid"):
        complete_payment(payment, entity.get("id"))
    elif event.get("event") == "payment.failed":
        fail_payment(payment)
    return jsonify({"ok": True})


@bp.get("/checkout/orders/<order_id>")
def get_order(order_id: str):
    user = current_user()
    row = db.session.get(Order, order_id)
    if row is None or (row.user_id != user.id and not user.can("orders.view")):
        raise NotFound("This order does not exist.")
    group = [row] if not row.group_id else Order.query.filter_by(
        group_id=row.group_id, user_id=row.user_id).order_by(Order.created_at).all()
    return jsonify({"order": order(row), "group": [order(o) for o in group]})


# --- admin: orders and refunds --------------------------------------------------------------

@bp.get("/admin/orders")
@permission_required("orders.view")
def admin_orders():
    rows = Order.query.order_by(Order.created_at.desc()).all()
    return jsonify([order(o) for o in rows])


def _rupees(paise: int) -> str:
    """₹1,299 for whole rupees, ₹1,299.50 otherwise (as the site shows prices)."""
    return f"{paise // 100:,}" if paise % 100 == 0 else f"{paise / 100:,.2f}"


class RefundIn(CamelModel):
    reason: str
    keep_access: bool = False


@bp.post("/admin/orders/<order_id>/refund")
@permission_required("orders.refund")
def refund(order_id: str):
    """Full refund. Unless `keepAccess`, the access this order gave ends at once."""
    data = body(RefundIn)
    actor = current_user()
    row = db.session.get(Order, order_id)
    if row is None:
        raise NotFound("This order no longer exists.")
    if row.status == "refunded":
        raise Unprocessable("This order is already refunded.")
    if row.status != "paid":
        raise Unprocessable("Only paid orders can be refunded.")
    reason = data.reason.strip()
    if len(reason) < 5:
        raise Unprocessable("Give a short reason (at least 5 characters).")
    linked = [] if data.keep_access else Entitlement.query.filter_by(
        order_id=order_id, status="active").all()
    # Money first: if Razorpay refuses, nothing changes here and the admin sees why.
    gateway_refund = payments.refund(row.payment_ref or "", row.amount_paise,
                                     f"{row.id}: {reason}") if row.amount_paise > 0 else None
    row.status = "refunded"
    row.refund = {"at": iso(utcnow()), "byName": actor.name, "reason": reason,
                  "amountPaise": row.amount_paise, "gatewayRefundId": gateway_refund}
    for ent in linked:
        ent.status = "revoked"
    customer = db.session.get(User, row.user_id)
    record(actor, "order.refunded",
           f"Refunded ₹{_rupees(row.amount_paise)} to {customer.name if customer else 'a user'} "
           f"for {row.product_name} ({row.id}): {reason}{' — access kept' if data.keep_access else ''}",
           [row.id])
    db.session.commit()
    return jsonify({"order": order(row), "removedAccess": len(linked)})


# --- admin: offers (coupon codes) -----------------------------------------------------------

class CouponIn(CamelModel):
    code: str
    description: str = Field(default="", max_length=200)
    discount_type: str
    value: int
    product_ids: list[str] = Field(default_factory=list)
    user_ids: list[str] = Field(default_factory=list)
    starts_at: str | None = None
    ends_at: str | None = None
    max_redemptions: int | None = Field(default=None, ge=1)
    show_at_checkout: bool = False
    is_active: bool = True


def _save_coupon(data: CouponIn, existing: Coupon | None) -> Coupon:
    code = coupon_service.normalize_code(data.code)
    if not re.fullmatch(r"[A-Z0-9]{3,20}", code):
        raise Unprocessable("The code must be 3–20 letters or digits.")
    clash = Coupon.query.filter(Coupon.code == code,
                                Coupon.id != (existing.id if existing else "")).first()
    if clash:
        raise Unprocessable("Another offer already uses this code.")
    if data.discount_type not in ("percent", "flat"):
        raise Unprocessable("Choose a percentage or an amount off.")
    if data.discount_type == "percent" and not 1 <= data.value <= 100:
        raise Unprocessable("A percentage discount must be between 1 and 100.")
    if data.discount_type == "flat" and data.value < 100:
        raise Unprocessable("A flat discount must be at least ₹1.")
    starts, ends = parse_iso(data.starts_at), parse_iso(data.ends_at)
    if starts and ends and ends <= starts:
        raise Unprocessable("The end date must be after the start date.")
    row = existing or Coupon(id=new_id("cpn"), created_at=utcnow())
    row.code = code
    row.description = data.description.strip()
    row.discount_type = data.discount_type
    row.value = data.value
    row.product_ids = list(dict.fromkeys(data.product_ids))
    row.user_ids = list(dict.fromkeys(data.user_ids))
    row.starts_at, row.ends_at = starts, ends
    row.max_redemptions = data.max_redemptions
    row.show_at_checkout = data.show_at_checkout
    row.is_active = data.is_active
    if existing is None:
        db.session.add(row)
    return row


@bp.get("/admin/offers")
@permission_required("products.write", "access.grant", "users.view")
def admin_offers():
    rows = Coupon.query.order_by(Coupon.created_at.desc()).all()
    return jsonify([coupon(c, coupon_service.redeemed_by(c.id)) for c in rows])


@bp.post("/admin/offers")
@permission_required("products.write")
def create_offer():
    actor = current_user()
    row = _save_coupon(body(CouponIn), None)
    record(actor, "offer.saved", f"Created offer {row.code}{'' if row.is_active else ' (off)'}",
           [row.id])
    db.session.commit()
    return jsonify(coupon(row, [])), 201


@bp.put("/admin/offers/<coupon_id>")
@permission_required("products.write")
def update_offer(coupon_id: str):
    actor = current_user()
    existing = db.session.get(Coupon, coupon_id)
    if existing is None:
        raise NotFound("This offer no longer exists.")
    row = _save_coupon(body(CouponIn), existing)
    record(actor, "offer.saved", f"Edited offer {row.code}{'' if row.is_active else ' (off)'}",
           [row.id])
    db.session.commit()
    return jsonify(coupon(row, coupon_service.redeemed_by(row.id)))


@bp.delete("/admin/offers/<coupon_id>")
@permission_required("products.write")
def delete_offer(coupon_id: str):
    actor = current_user()
    row = db.session.get(Coupon, coupon_id)
    if row is None:
        raise NotFound("This offer no longer exists.")
    record(actor, "offer.deleted", f"Deleted offer {row.code}", [row.id])
    db.session.delete(row)
    db.session.commit()
    return jsonify({"ok": True})
