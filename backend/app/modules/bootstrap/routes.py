"""`GET /api/v1/bootstrap`: everything the app shows, in one request.

* public: site config, legal pages, catalogue, exams, prompts, approved reviews;
* `me` (signed in): the learner's own access, orders, cart, wishlist, downloads, reminders, bell
  state and the offers they may use;
* `admin` (staff): only what the staff member's permissions allow.

The catalogue is small (tens of courses), so one call is cheaper than many. Each part also has
its own endpoint (see docs/api) for when lists grow and need pages.
"""

from flask import Blueprint, jsonify

from app.core import payments
from app.core.auth import optional_user
from app.core.clock import iso
from app.extensions import db
from app.models import (
    AuditEntry, Broadcast, CartItem, Category, Coupon, Entitlement, Exam, ExamReminder,
    MediaAsset, NotificationState, Order, Prompt, PromptCategory, Review, SavedDownload, Section,
    User, UserBatch, WishlistItem,
)
from app.modules.cart.routes import cart_json, wishlist_json
from app.modules.catalog.routes import listed_courses, listed_products
from app.modules.checkout.routes import visible_coupons
from app.modules.cms.service import legal_pages, site_config
from app.modules.notifications.routes import broadcasts_for
from app.serializers import (
    account, audit, batch, broadcast, category, coupon, course, entitlement, exam, media, order,
    product, prompt, prompt_category, review, section,
)
from app.services.catalog import resource_index
from app.services.coupons import redeemed_by

from .version import data_version

bp = Blueprint("bootstrap", __name__, url_prefix="/api/v1")


def _reviews(rows, titles):
    return [review(r, titles.get(r.course_id, "")) for r in rows]


@bp.get("/bootstrap/version")
def version():
    """Changes whenever `/bootstrap` has something new for this caller."""
    return jsonify({"version": data_version(optional_user())})


@bp.get("/bootstrap")
def bootstrap():
    user = optional_user()
    # Read first: a change made while this answer is built is then noticed by the next check.
    version_before = data_version(user)
    courses = listed_courses(user)
    titles = {c.id: c.title for c in courses}
    can_write = bool(user and user.can("content.write"))
    prompt_query = Prompt.query.order_by(Prompt.created_at.desc())
    if not can_write:
        prompt_query = prompt_query.filter(Prompt.status == "published")
    public_reviews = Review.query.filter(Review.status == "approved").all()
    if user:
        public_reviews += Review.query.filter(Review.user_id == user.id,
                                              Review.status != "approved").all()
    data = {
        "version": version_before,
        "site": site_config(),
        "legalPages": legal_pages(),
        "catalog": {
            "categories": [category(c) for c in Category.query.order_by(Category.position)],
            "sections": [section(s) for s in Section.query.all()],
            "courses": [course(c, with_links=can_write) for c in courses],
            "products": [product(p) for p in listed_products(user, courses)],
        },
        "exams": [exam(e) for e in Exam.query.order_by(Exam.apply_ends_at)],
        "prompts": {
            "categories": [prompt_category(c) for c in
                           PromptCategory.query.order_by(PromptCategory.position)],
            "prompts": [prompt(p) for p in prompt_query.all()],
        },
        "reviews": _reviews(public_reviews, titles),
        "payments": {"provider": payments.provider()},
        "me": None,
        "admin": None,
    }
    if user is None:
        return jsonify(data)

    index = resource_index()
    state = db.session.get(NotificationState, user.id)
    data["me"] = {
        "userId": user.id,
        "entitlements": [entitlement(e, index) for e in Entitlement.query.filter_by(user_id=user.id)],
        "orders": [order(o) for o in Order.query.filter_by(user_id=user.id)
                   .order_by(Order.created_at.desc())],
        "cart": cart_json(user.id),
        "wishlist": wishlist_json(user.id),
        "downloads": [{"id": d.id, "userId": d.user_id, "courseId": d.course_id,
                       "lessonId": d.lesson_id, "savedAt": iso(d.saved_at)}
                      for d in SavedDownload.query.filter_by(user_id=user.id)],
        "examReminders": [r.exam_id for r in ExamReminder.query.filter_by(user_id=user.id)],
        "notifications": {"broadcasts": broadcasts_for(user),
                          "read": state.read if state else [],
                          "cleared": state.cleared if state else []},
        "coupons": visible_coupons(user),
        "referralCode": user.referral_code,
    }
    if user.is_staff:
        data["admin"] = admin_snapshot(user, index, titles)
    return jsonify(data)


def admin_snapshot(user: User, index: dict, titles: dict) -> dict:
    can = user.can
    sees_users = can("users.view") or can("access.grant") or can("admins.manage")
    snapshot: dict = {"permissions": user.permissions}
    if sees_users:
        snapshot["accounts"] = [account(u) for u in User.query.order_by(User.created_at.desc())]
        snapshot["entitlements"] = [entitlement(e, index) for e in Entitlement.query.all()]
    if can("orders.view"):
        snapshot["orders"] = [order(o) for o in Order.query.order_by(Order.created_at.desc())]
    if can("products.write") or can("access.grant") or can("users.view"):
        snapshot["coupons"] = [coupon(c, redeemed_by(c.id)) for c in
                               Coupon.query.order_by(Coupon.created_at.desc())]
    if can("users.view"):
        carts: dict[str, list] = {}
        for row in CartItem.query.order_by(CartItem.added_at):
            carts.setdefault(row.user_id, []).append(
                {"priceId": row.price_id, "productId": row.product_id,
                 "addedAt": iso(row.added_at)})
        snapshot["carts"] = carts
        wishlists: dict[str, list] = {}
        for row in WishlistItem.query.order_by(WishlistItem.added_at):
            wishlists.setdefault(row.user_id, []).append(row.course_id)
        snapshot["wishlists"] = wishlists
    if can("access.grant"):
        snapshot["batches"] = [batch(b) for b in UserBatch.query.order_by(UserBatch.created_at.desc())]
    audit_query = AuditEntry.query.order_by(AuditEntry.at.desc())
    if not can("admins.manage"):
        audit_query = audit_query.filter(AuditEntry.action == "access.reminded")
    snapshot["audit"] = [audit(a) for a in audit_query.limit(2000)]
    if can("content.write"):
        snapshot["reviews"] = [review(r, titles.get(r.course_id, ""))
                               for r in Review.query.order_by(Review.created_at.desc())]
    if can("content.view") or can("site.write"):
        snapshot["media"] = [media(m) for m in
                             MediaAsset.query.order_by(MediaAsset.created_at.desc()).limit(500)]
    if can("site.write"):
        snapshot["broadcasts"] = [broadcast(b) for b in
                                  Broadcast.query.order_by(Broadcast.sent_at.desc())]
        reminders: dict[str, list] = {}
        for row in ExamReminder.query.all():
            reminders.setdefault(row.user_id, []).append(row.exam_id)
        snapshot["examReminders"] = reminders
    return snapshot
