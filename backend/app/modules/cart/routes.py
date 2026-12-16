"""`/api/v1/me/cart` and `/api/v1/me/wishlist`. See docs/api/cart.md."""

from flask import Blueprint, jsonify
from pydantic import Field

from app.core.auth import current_user
from app.core.clock import iso, parse_iso, utcnow
from app.core.errors import Unprocessable
from app.core.http import CamelModel, body
from app.extensions import db
from app.models import CartItem, Course, Price, WishlistItem

bp = Blueprint("cart", __name__, url_prefix="/api/v1/me")
MAX_CART_ITEMS = 10


def cart_json(user_id: str) -> list[dict]:
    rows = CartItem.query.filter_by(user_id=user_id).order_by(CartItem.added_at).all()
    return [{"priceId": r.price_id, "productId": r.product_id, "addedAt": iso(r.added_at)}
            for r in rows]


def wishlist_json(user_id: str) -> list[str]:
    rows = WishlistItem.query.filter_by(user_id=user_id).order_by(WishlistItem.added_at).all()
    return [r.course_id for r in rows]


@bp.get("/cart")
def get_cart():
    return jsonify(cart_json(current_user().id))


class CartLine(CamelModel):
    price_id: str
    product_id: str | None = None
    added_at: str | None = None


class CartIn(CamelModel):
    items: list[CartLine] = Field(max_length=MAX_CART_ITEMS * 2)


@bp.put("/cart")
def put_cart():
    """Replace the cart. One plan per course (the last one wins); unknown plans are dropped."""
    user = current_user()
    lines: dict[str, CartItem] = {}
    for line in body(CartIn).items:
        price = db.session.get(Price, line.price_id)
        if price is None:
            continue
        lines[price.product_id] = CartItem(
            user_id=user.id, product_id=price.product_id, price_id=price.id,
            added_at=parse_iso(line.added_at) if line.added_at else utcnow())
    if len(lines) > MAX_CART_ITEMS:
        raise Unprocessable(f"Your cart can hold at most {MAX_CART_ITEMS} courses.")
    CartItem.query.filter_by(user_id=user.id).delete()
    db.session.add_all(lines.values())
    db.session.commit()
    return jsonify(cart_json(user.id))


@bp.get("/wishlist")
def get_wishlist():
    return jsonify(wishlist_json(current_user().id))


class WishlistIn(CamelModel):
    course_ids: list[str] = Field(max_length=200)


@bp.put("/wishlist")
def put_wishlist():
    user = current_user()
    ids = list(dict.fromkeys(body(WishlistIn).course_ids))
    known = {c.id for c in Course.query.filter(Course.id.in_(ids)).all()} if ids else set()
    WishlistItem.query.filter_by(user_id=user.id).delete()
    db.session.add_all(WishlistItem(user_id=user.id, course_id=cid) for cid in ids if cid in known)
    db.session.commit()
    return jsonify(wishlist_json(user.id))
