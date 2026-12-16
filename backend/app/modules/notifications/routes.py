"""The bell: admin messages that reach this learner, and what they read or cleared.
Alerts about access, exams, offers and the cart are computed from the learner's own data.
See docs/api/notifications.md."""

from flask import Blueprint, jsonify
from pydantic import Field

from app.core.audit import record
from app.core.auth import current_user, permission_required
from app.core.errors import NotFound, Unprocessable
from app.core.http import CamelModel, body
from app.core.ids import new_id
from app.extensions import db
from app.models import Broadcast, NotificationState, User
from app.modules.cms.rules import is_link_target
from app.serializers import broadcast
from app.services.viewer import is_customer, segment_reaches

bp = Blueprint("notifications", __name__, url_prefix="/api/v1")
MAX_IDS = 500


def broadcasts_for(user: User) -> list[dict]:
    customer = is_customer(user)
    rows = Broadcast.query.order_by(Broadcast.sent_at.desc()).limit(100).all()
    return [broadcast(b) for b in rows if segment_reaches(b.segment, user, customer)]


def state_for(user: User) -> NotificationState:
    row = db.session.get(NotificationState, user.id)
    if row is None:
        row = NotificationState(user_id=user.id, read=[], cleared=[])
        db.session.add(row)
    return row


@bp.get("/me/notifications")
def my_notifications():
    user = current_user()
    state = db.session.get(NotificationState, user.id)
    return jsonify({"broadcasts": broadcasts_for(user),
                    "read": state.read if state else [], "cleared": state.cleared if state else []})


class IdsIn(CamelModel):
    ids: list[str] = Field(max_length=MAX_IDS)


@bp.post("/me/notifications/read")
def mark_read():
    user = current_user()
    state = state_for(user)
    state.read = list(dict.fromkeys([*state.read, *body(IdsIn).ids]))[-MAX_IDS:]
    db.session.commit()
    return jsonify({"read": state.read, "cleared": state.cleared})


@bp.post("/me/notifications/clear")
def clear():
    user = current_user()
    state = state_for(user)
    state.cleared = list(dict.fromkeys([*state.cleared, *body(IdsIn).ids]))[-MAX_IDS:]
    db.session.commit()
    return jsonify({"read": state.read, "cleared": state.cleared})


# --- admin ----------------------------------------------------------------------------------

class SegmentIn(CamelModel):
    who: str = "everyone"
    interests: list[str] = Field(default_factory=list)
    user_ids: list[str] = Field(default_factory=list)


class BroadcastIn(CamelModel):
    title: str
    body: str = ""
    link: str | None = None
    segment: SegmentIn = Field(default_factory=SegmentIn)


def broadcast_problem(data: BroadcastIn) -> str | None:
    if not (len(data.title.strip()) >= 5 and len(data.title) <= 80):
        return "The title should be 5 to 80 characters."
    if len(data.body) > 300:
        return "Keep the message under 300 characters."
    if data.link and not is_link_target(data.link.strip()):
        return "Use a site path like /courses or a full https:// address."
    if data.segment.who not in ("everyone", "customers", "non_customers"):
        return "Choose who gets the message."
    return None


@bp.get("/admin/broadcasts")
@permission_required("site.write")
def admin_broadcasts():
    return jsonify([broadcast(b) for b in Broadcast.query.order_by(Broadcast.sent_at.desc())])


def send_broadcast(actor: User, title: str, text: str, link: str | None, segment: dict) -> Broadcast:
    row = Broadcast(id=new_id("bc", 10), title=title, body=text, link=link, segment=segment,
                    sent_by=actor.name)
    db.session.add(row)
    return row


@bp.post("/admin/broadcasts")
@permission_required("site.write")
def create_broadcast():
    data = body(BroadcastIn)
    if problem := broadcast_problem(data):
        raise Unprocessable(problem)
    actor = current_user()
    row = send_broadcast(actor, data.title.strip(), data.body.strip(),
                         (data.link or "").strip() or None,
                         data.segment.model_dump(by_alias=True))
    record(actor, "notification.sent", f"Sent “{row.title}”", [row.id])
    db.session.commit()
    return jsonify(broadcast(row)), 201


@bp.delete("/admin/broadcasts/<broadcast_id>")
@permission_required("site.write")
def delete_broadcast(broadcast_id: str):
    row = db.session.get(Broadcast, broadcast_id)
    if row is None:
        raise NotFound("This message no longer exists.")
    record(current_user(), "notification.deleted",
           "Deleted a sent message (it disappears from bells)", [row.id])
    db.session.delete(row)
    db.session.commit()
    return jsonify({"ok": True})
