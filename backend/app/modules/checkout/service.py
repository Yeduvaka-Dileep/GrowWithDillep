"""Checkout: price lines → payment → (verified) orders + access. ARCHITECTURE §8.2.

The amount always comes from the catalogue and the discount from the code, never from the page.
Access is granted only after the payment is verified; a failed payment grants nothing.
"""

from dataclasses import dataclass

from app.core import payments
from app.core.clock import utcnow
from app.core.errors import ApiError, Unprocessable
from app.core.ids import new_id
from app.extensions import db
from app.models import CartItem, Coupon, CouponRedemption, Order, Payment, User
from app.services import access as access_service
from app.services import coupons as coupon_service
from app.services.catalog import PriceDetails, price_details

DECLINED = "The payment was declined. No money was taken — please try again."


@dataclass
class Line:
    details: PriceDetails
    discount: int = 0


def build_lines(user: User, price_ids: list[str], coupon_code: str | None):
    if not price_ids:
        raise Unprocessable("Your cart is empty.")
    details = [price_details(pid) for pid in price_ids]
    if any(d is None for d in details):
        raise Unprocessable("This plan is no longer available." if len(price_ids) == 1 else
                            "A plan in your cart is no longer on sale. Remove it and try again.")
    if len({d.product.id for d in details}) != len(details):
        raise Unprocessable("Keep one plan per course in your cart.")
    now = utcnow()
    for d in details:
        first = d.resources[0]
        if access_service.adds_nothing(user.id, first["id"], d.price.validity_days,
                                       d.price.fixed_ends_at, now):
            raise Unprocessable(
                f"{d.product.name}: this plan would not extend your access."
                + (" Remove it from the cart." if len(details) > 1 else ""))
    lines = [Line(d) for d in details]
    coupon: Coupon | None = None
    if coupon_code:
        found = coupon_service.find(coupon_code)
        if len(lines) == 1:
            check = coupon_service.evaluate(found, user_id=user.id,
                                            product_id=details[0].product.id,
                                            amount=details[0].price.amount_paise, now=now)
            per_line = [check.discount] if check.ok else []
        else:
            check = coupon_service.evaluate_cart(
                found, user_id=user.id,
                lines=[(d.product.id, d.price.amount_paise) for d in details], now=now)
            per_line = check.per_line
        if not check.ok:
            raise Unprocessable(check.reason)
        coupon = check.coupon
        for line, discount in zip(lines, per_line, strict=True):
            line.discount = discount
    return lines, coupon


def create_payment(user: User, price_ids: list[str], coupon_code: str | None) -> Payment:
    lines, coupon = build_lines(user, price_ids, coupon_code)
    total = sum(line.details.price.amount_paise - line.discount for line in lines)
    gateway = "free" if total == 0 else payments.provider()
    if gateway == "razorpay" and total < payments.MIN_RAZORPAY_PAISE:
        raise Unprocessable("The amount to pay must be at least ₹1.")
    payment = Payment(
        id=new_id("pmt"), user_id=user.id, provider=gateway, amount_paise=total,
        lines=[{"priceId": line.details.price.id, "discountPaise": line.discount} for line in lines],
        coupon_code=coupon.code if coupon else None, status="created",
    )
    payment.provider_order_id = (
        f"order_FREE{payment.id}" if gateway == "free"
        else payments.create_gateway_order(payment.id, total))
    db.session.add(payment)
    db.session.commit()
    return payment


def _draft_orders(payment: Payment, user: User) -> list[tuple[Order, PriceDetails]]:
    group_id = new_id("grp", 8) if len(payment.lines) > 1 else None
    result = []
    for line in payment.lines:
        details = price_details(line["priceId"])
        if details is None:
            raise ApiError("A plan was taken off sale during payment. Contact support.")
        discount = line["discountPaise"]
        result.append((Order(
            id=new_id("ord", 10), user_id=user.id, product_id=details.product.id,
            product_name=details.product.name, price_id=details.price.id,
            plan_label=details.price.label,
            amount_paise=details.price.amount_paise - discount,
            coupon_code=payment.coupon_code if discount > 0 else None, discount_paise=discount,
            status="failed", payment_id=payment.id, group_id=group_id, created_at=utcnow(),
        ), details))
    return result


def fail_payment(payment: Payment) -> list[Order]:
    if payment.status != "created":
        return Order.query.filter_by(payment_id=payment.id).all()
    user = db.session.get(User, payment.user_id)
    orders = [o for o, _ in _draft_orders(payment, user)]
    db.session.add_all(orders)
    payment.status = "failed"
    payment.completed_at = utcnow()
    db.session.commit()
    return orders


def complete_payment(payment: Payment, payment_ref: str) -> list[Order]:
    """Idempotent: the checkout callback and the webhook may both arrive."""
    if payment.status == "paid":
        return Order.query.filter_by(payment_id=payment.id).all()
    if payment.status == "failed":
        # The browser gave up (window closed) but the gateway captured the money after all
        # (webhook): replace the failed orders with paid ones.
        Order.query.filter_by(payment_id=payment.id, status="failed").delete()
    user = db.session.get(User, payment.user_id)
    now = utcnow()
    orders = []
    for order, details in _draft_orders(payment, user):
        order.status = "paid"
        order.payment_ref = payment_ref
        granted = None
        for resource in details.resources:
            ent = access_service.grant(
                user_id=user.id, resource=resource,
                product_name=f"{details.product.name} — {details.price.label}", source="purchase",
                validity_days=details.price.validity_days,
                fixed_ends_at=details.price.fixed_ends_at, order_id=order.id, now=now)
            granted = granted or ent
        order.access_until = granted.expires_at if granted else None
        db.session.add(order)
        orders.append(order)
    if payment.coupon_code:
        coupon = coupon_service.find(payment.coupon_code)
        if coupon and not CouponRedemption.query.filter_by(coupon_id=coupon.id,
                                                            user_id=user.id).first():
            db.session.add(CouponRedemption(coupon_id=coupon.id, user_id=user.id,
                                            payment_id=payment.id))
    bought = {o.product_id for o in orders}
    CartItem.query.filter(CartItem.user_id == user.id, CartItem.product_id.in_(bought)).delete()
    payment.status = "paid"
    payment.provider_payment_id = payment_ref
    payment.completed_at = now
    _count_learners(orders)
    db.session.commit()
    return orders


def _count_learners(orders: list[Order]) -> None:
    from app.models import Course, Product
    for order in orders:
        product = db.session.get(Product, order.product_id)
        for resource_id in (product.resource_ids if product else []):
            course = db.session.get(Course, resource_id)
            if course:
                course.learners_count = (course.learners_count or 0) + 1
