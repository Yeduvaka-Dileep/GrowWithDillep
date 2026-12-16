"""Course reviews by buyers, moderated by staff. See docs/api/reviews.md."""

import re

from flask import Blueprint, jsonify
from pydantic import Field

from app.core.access import compute_access, user_entitlements
from app.core.audit import record
from app.core.auth import current_user, optional_user, permission_required
from app.core.clock import utcnow
from app.core.errors import NotFound, Unprocessable
from app.core.http import CamelModel, body
from app.core.ids import new_id
from app.extensions import db, limiter
from app.models import Course, Review
from app.modules.cms.service import get_part, set_part
from app.serializers import review

bp = Blueprint("reviews", __name__, url_prefix="/api/v1")
REVIEWER_STATES = ("owned", "expiring", "expired")


def _titles() -> dict[str, str]:
    return {c.id: c.title for c in Course.query.all()}


def _json(rows) -> list[dict]:
    titles = _titles()
    return [review(r, titles.get(r.course_id, "")) for r in rows]


@bp.get("/reviews")
def public_reviews():
    """Approved reviews (all courses) plus the caller's own, whatever their status."""
    user = optional_user()
    rows = Review.query.filter(Review.status == "approved").all()
    if user:
        rows += Review.query.filter(Review.user_id == user.id, Review.status != "approved").all()
    return jsonify(_json(sorted(rows, key=lambda r: r.created_at, reverse=True)))


def review_problem(rating: int, text: str) -> str | None:
    if not 1 <= rating <= 5:
        return "Choose 1 to 5 stars."
    length = len(text.strip())
    if length < 20:
        return "Write at least 20 characters about the course."
    if length > 1000:
        return "Keep the review under 1000 characters."
    if re.search(r"https?://|www\.", text, re.I):
        return "Links are not allowed in reviews."
    return None


class ReviewIn(CamelModel):
    rating: int
    text: str = Field(max_length=2000)


@bp.put("/courses/<course_id>/reviews/me")
@limiter.limit("20 per hour")
def write_review(course_id: str):
    """Buyers only (bought now or before). Editing sends it back to the approval queue."""
    user = current_user()
    data = body(ReviewIn)
    course = db.session.get(Course, course_id)
    if course is None:
        raise NotFound("This course does not exist.")
    access = compute_access(path=course.path, visibility=course.visibility, is_preview=False,
                            user=user, entitlements=user_entitlements(user))
    if course.visibility != "paid" or access["state"] not in REVIEWER_STATES:
        raise Unprocessable("Only learners who bought this course can review it.")
    if problem := review_problem(data.rating, data.text):
        raise Unprocessable(problem)
    row = Review.query.filter_by(course_id=course_id, user_id=user.id).first()
    if row is None:
        row = Review(id=new_id("rev"), course_id=course_id, user_id=user.id)
        db.session.add(row)
    parts = user.name.split()
    row.user_name = f"{parts[0]} {parts[1][0]}." if len(parts) > 1 else user.name
    row.rating = data.rating
    row.text = data.text.strip()
    row.status = "pending"
    row.created_at = utcnow()
    row.moderated_by = None
    db.session.commit()
    return jsonify(review(row, course.title))


# --- admin ----------------------------------------------------------------------------------

def _get(review_id: str) -> Review:
    row = db.session.get(Review, review_id)
    if row is None:
        raise NotFound("This review no longer exists.")
    return row


def _refresh_rating(course_id: str) -> None:
    approved = Review.query.filter_by(course_id=course_id, status="approved").all()
    course = db.session.get(Course, course_id)
    if course and approved:
        course.rating = round(sum(r.rating for r in approved) / len(approved), 1)
        course.rating_count = len(approved)


@bp.get("/admin/reviews")
@permission_required("content.write")
def admin_reviews():
    return jsonify(_json(Review.query.order_by(Review.created_at.desc()).all()))


class ModerateIn(CamelModel):
    status: str


@bp.post("/admin/reviews/<review_id>/moderate")
@permission_required("content.write")
def moderate(review_id: str):
    data = body(ModerateIn)
    if data.status not in ("approved", "rejected"):
        raise Unprocessable("Approve or reject the review.")
    actor = current_user()
    row = _get(review_id)
    row.status = data.status
    row.moderated_by = actor.name
    db.session.flush()
    _refresh_rating(row.course_id)
    title = _titles().get(row.course_id, "a course")
    record(actor, "review.moderated",
           f"{'Approved' if data.status == 'approved' else 'Rejected'} {row.user_name}'s review "
           f"of {title}", [row.id])
    db.session.commit()
    return jsonify(review(row, title))


class ReplyIn(CamelModel):
    reply: str = ""


@bp.post("/admin/reviews/<review_id>/reply")
@permission_required("content.write")
def reply(review_id: str):
    text = body(ReplyIn).reply.strip()
    if len(text) > 500:
        raise Unprocessable("Keep the reply under 500 characters.")
    row = _get(review_id)
    row.reply = text or None
    record(current_user(), "review.moderated",
           "Replied to a review" if text else "Removed a review reply", [row.id])
    db.session.commit()
    return jsonify(review(row, _titles().get(row.course_id, "")))


@bp.delete("/admin/reviews/<review_id>")
@permission_required("content.write")
def delete_review(review_id: str):
    row = _get(review_id)
    course_id = row.course_id
    record(current_user(), "review.moderated", "Deleted a review", [row.id])
    db.session.delete(row)
    db.session.flush()
    _refresh_rating(course_id)
    db.session.commit()
    return jsonify({"ok": True})


@bp.post("/admin/reviews/<review_id>/promote")
@permission_required("site.write")
def promote(review_id: str):
    """Copy an approved review into the first testimonials block of the homepage (once)."""
    actor = current_user()
    row = _get(review_id)
    if row.status != "approved":
        raise Unprocessable("Approve the review first.")
    if row.promoted:
        raise Unprocessable("This review is already on the homepage.")
    title = _titles().get(row.course_id, "")
    testimonial = {
        "id": new_id("t", 8), "name": row.user_name, "role": f"{title} learner",
        "quote": row.text if len(row.text) <= 300 else row.text[:297] + "…",
        "rating": row.rating, "photo": None, "visible": True,
    }
    sections = list(get_part("homepage") or [])
    index = next((i for i, s in enumerate(sections) if s.get("type") == "testimonials"), -1)
    if index == -1:
        sections.append({
            "id": new_id("sec", 8), "type": "testimonials", "visible": True,
            "heading": "What our learners say", "subheading": "",
            "audience": {"who": "everyone", "interests": []}, "startsAt": None, "endsAt": None,
            "layout": "carousel", "items": [testimonial],
        })
    else:
        block = dict(sections[index])
        block["items"] = [testimonial, *(block.get("items") or [])]
        sections[index] = block
    set_part("homepage", sections, actor.name)
    row.promoted = True
    record(actor, "review.promoted",
           f"Added {row.user_name}'s review to the homepage testimonials", [row.id])
    db.session.commit()
    return jsonify(review(row, title))
