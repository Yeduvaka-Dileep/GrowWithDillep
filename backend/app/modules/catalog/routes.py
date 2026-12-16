"""`/api/v1/catalog/*` (public) and `/api/v1/admin/courses/*`. See docs/api/catalog.md."""

from flask import Blueprint, jsonify, request

from app.core.access import compute_access, user_entitlements
from app.core.audit import record
from app.core.auth import current_user, optional_user, permission_required
from app.core.clock import iso, utcnow
from app.core.errors import NotFound
from app.core.http import body
from app.extensions import db
from app.models import Category, Course, Entitlement, Product, Section, User
from app.serializers import category, course, product, section
from app.services.catalog import price_details

from .free_resources import complete
from .schemas import CourseDraftIn, FreeResourceIn, StatusIn
from .service import STATUS_LABEL, assert_can_manage, delete_course, save_course

bp = Blueprint("catalog", __name__, url_prefix="/api/v1")


def listed_courses(user: User | None) -> list[Course]:
    """Published courses for everyone; staff also see drafts and disabled ones."""
    query = Course.query.order_by(Course.created_at)
    if not (user and user.is_staff):
        query = query.filter(Course.status == "published")
    return query.all()


def listed_products(user: User | None, courses: list[Course]) -> list[Product]:
    products = Product.query.all()
    if user and user.is_staff:
        return products
    ids = {c.id for c in courses}
    return [p for p in products if p.is_active and any(r in ids for r in p.resource_ids)]


@bp.get("/catalog")
def catalog():
    """Everything the catalogue pages need in one cached call (the list is small)."""
    user = optional_user()
    courses = listed_courses(user)
    can_write = bool(user and user.can("content.write"))
    return jsonify({
        "categories": [category(c) for c in Category.query.order_by(Category.position)],
        "sections": [section(s) for s in Section.query.all()],
        "courses": [course(c, with_links=can_write) for c in courses],
        "products": [product(p) for p in listed_products(user, courses)],
    })


@bp.get("/catalog/courses/<slug>")
def course_detail(slug: str):
    user = optional_user()
    row = Course.query.filter_by(slug=slug).first()
    if row is None or (row.status != "published" and not (user and user.is_staff)):
        raise NotFound("This course does not exist.")
    access = compute_access(path=row.path, visibility=row.visibility, is_preview=False,
                            user=user, entitlements=user_entitlements(user))
    if "expiresAt" in access:
        access["expiresAt"] = iso(access["expiresAt"])
    return jsonify({"course": course(row), "access": access})


@bp.get("/catalog/prices/<price_id>")
def price_detail(price_id: str):
    details = price_details(price_id)
    if details is None:
        raise NotFound("This plan is no longer available.")
    return jsonify({"product": product(details.product),
                    "price": next(p for p in product(details.product)["prices"]
                                  if p["id"] == price_id),
                    "resources": details.resources})


# --- admin ----------------------------------------------------------------------------------

def _draft(course_id: str | None) -> CourseDraftIn:
    """The editor's form. Free resources may be partly filled in; paid courses may not."""
    raw = request.get_json(silent=True)
    if isinstance(raw, dict) and raw.get("visibility") == "public":
        draft = body(FreeResourceIn)
        assert_can_manage("public", current_user())
        draft.id = course_id
        return complete(draft, db.session.get(Course, course_id) if course_id else None)
    draft = body(CourseDraftIn)
    draft.id = course_id
    return draft


@bp.post("/admin/courses")
@permission_required("content.write")
def create_course():
    draft = _draft(None)
    actor = current_user()
    row = save_course(draft, actor)
    record(actor, "content.created", f"Created “{row.title}”", [row.id])
    db.session.commit()
    return jsonify(_course_with_product(row)), 201


@bp.put("/admin/courses/<course_id>")
@permission_required("content.write")
def update_course(course_id: str):
    draft = _draft(course_id)
    actor = current_user()
    row = save_course(draft, actor)
    record(actor, "content.updated", f"Edited “{row.title}”", [row.id])
    db.session.commit()
    return jsonify(_course_with_product(row))


@bp.patch("/admin/courses/<course_id>/status")
@permission_required("content.write")
def set_status(course_id: str):
    data = body(StatusIn)
    actor = current_user()
    row = db.session.get(Course, course_id)
    if row is None:
        raise NotFound("This course no longer exists.")
    assert_can_manage(row.visibility, actor)
    row.status = data.status
    row.updated_at = utcnow()
    record(actor, "content.status", f"Set “{row.title}” to {STATUS_LABEL[data.status]}", [row.id])
    db.session.commit()
    return jsonify(course(row, with_links=True))


@bp.delete("/admin/courses/<course_id>")
@permission_required("content.write")
def remove_course(course_id: str):
    actor = current_user()
    row = db.session.get(Course, course_id)
    if row is None:
        raise NotFound("This course no longer exists.")
    assert_can_manage(row.visibility, actor)
    title = row.title
    now = utcnow()
    learners = Entitlement.query.filter(
        Entitlement.resource_id == course_id, Entitlement.status == "active",
        Entitlement.starts_at <= now, Entitlement.expires_at > now).count()
    delete_course(row)
    record(actor, "content.deleted", f"Deleted “{title}”", [course_id])
    db.session.commit()
    return jsonify({"ok": True, "learnersWithAccess": learners})


def _course_with_product(row: Course) -> dict:
    from .service import product_for_course

    found = product_for_course(row.id)
    return {"course": course(row, with_links=True), "product": product(found) if found else None}
