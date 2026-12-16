"""`/api/v1/admin/*`: users, team, access, bulk actions, groups, renewals, carts, activity log.
Course, offer, order, site, prompt, review, exam and message endpoints live in their modules.
See docs/api/admin.md."""

from flask import Blueprint, jsonify
from pydantic import Field

from app.core import mailer
from app.core.access import is_active
from app.core.audit import record
from app.core.auth import current_user, permission_required, staff_required
from app.core.clock import IST, parse_iso, utcnow
from app.core.errors import NotFound, Unprocessable
from app.core.http import CamelModel, body
from app.core.ids import new_id
from app.extensions import db
from app.models import AuditEntry, CartItem, Coupon, Entitlement, Order, User, UserBatch
from app.modules.auth.sessions import revoke_all
from app.modules.notifications.routes import send_broadcast
from app.serializers import account, audit, batch, coupon, entitlement, order
from app.services import access as access_service
from app.services.catalog import resource_index, resource_ref

from .rules import (
    MAX_BULK_USERS, MAX_GRANT_DAYS, ROLE_LABEL, check_grant, check_restriction, check_role_change,
    pluralize,
)

bp = Blueprint("admin", __name__, url_prefix="/api/v1/admin")


def fmt_date(value) -> str:
    local = value.astimezone(IST)
    return f"{local.day} {local:%b %Y}"


def find_user(user_id: str) -> User:
    user = db.session.get(User, user_id)
    if user is None:
        raise NotFound("This user no longer exists.")
    return user


def find_entitlement(entitlement_id: str) -> tuple[Entitlement, User]:
    ent = db.session.get(Entitlement, entitlement_id)
    if ent is None:
        raise NotFound("This access record no longer exists.")
    return ent, find_user(ent.user_id)


def check(problem: str | None) -> None:
    if problem:
        raise Unprocessable(problem)


# --- users ----------------------------------------------------------------------------------

@bp.get("/users")
@permission_required("users.view", "access.grant", "admins.manage")
def users():
    now = utcnow()
    ents = Entitlement.query.all()
    rows = []
    for user in User.query.order_by(User.created_at.desc()).all():
        mine = [e for e in ents if e.user_id == user.id]
        rows.append({**account(user), "activeAccess": sum(1 for e in mine if is_active(e, now)),
                     "totalAccess": len(mine)})
    return jsonify(rows)


@bp.get("/users/<user_id>")
@permission_required("users.view", "access.grant")
def user_detail(user_id: str):
    user = find_user(user_id)
    index = resource_index()
    actor = current_user()
    return jsonify({
        "account": account(user),
        "entitlements": [entitlement(e, index) for e in Entitlement.query.filter_by(user_id=user_id)],
        "orders": [order(o) for o in Order.query.filter_by(user_id=user_id)
                   .order_by(Order.created_at.desc())] if actor.can("orders.view") else [],
    })


class RestrictIn(CamelModel):
    restrict: bool
    reason: str = ""


def _set_restricted(actor: User, target: User, restrict: bool, reason: str) -> None:
    if restrict:
        target.status = "blocked"
        target.blocked_reason = reason.strip()
        target.token_version += 1
        revoke_all(target)
    else:
        target.status = "active"
        target.blocked_reason = None


@bp.post("/users/<user_id>/restrict")
@permission_required("users.manage")
def restrict_user(user_id: str):
    data = body(RestrictIn)
    actor = current_user()
    target = find_user(user_id)
    check(check_restriction(actor, target, data.restrict, data.reason))
    _set_restricted(actor, target, data.restrict, data.reason)
    record(actor, "user.restricted" if data.restrict else "user.unrestricted",
           f"Restricted {target.name}: {data.reason.strip()}" if data.restrict
           else f"Lifted the restriction on {target.name}", [target.id])
    db.session.commit()
    return jsonify(account(target))


class RoleIn(CamelModel):
    role: str | None = None


@bp.put("/users/<user_id>/role")
@permission_required("admins.manage")
def change_role(user_id: str):
    data = body(RoleIn)
    actor = current_user()
    target = find_user(user_id)
    check(check_role_change(actor, target, data.role))
    previous = target.admin_role
    target.admin_role = data.role
    target.token_version += 1  # new permissions at the next request
    summary = (f"{'Changed' if previous else 'Made'} {target.name} {ROLE_LABEL[data.role]}"
               if data.role else
               f"Removed staff access from {target.name} (was {ROLE_LABEL.get(previous, 'member')})")
    record(actor, "staff.role_changed", summary, [target.id])
    db.session.commit()
    return jsonify(account(target))


# --- access ---------------------------------------------------------------------------------

@bp.get("/entitlements")
@permission_required("users.view", "access.grant", "orders.view")
def all_entitlements():
    index = resource_index()
    return jsonify([entitlement(e, index) for e in Entitlement.query.all()])


class GrantIn(CamelModel):
    user_id: str
    resource_id: str
    validity_days: int | None = None
    fixed_ends_at: str | None = None
    label: str = Field(default="", max_length=120)


@bp.post("/access")
@permission_required("access.grant")
def grant_access():
    """Give access by hand. Existing access to the same content is extended instead."""
    data = body(GrantIn)
    actor = current_user()
    target = find_user(data.user_id)
    now = utcnow()
    fixed = parse_iso(data.fixed_ends_at)
    check(check_grant(actor, target, data.validity_days, fixed, now))
    resource = resource_ref(data.resource_id)
    if resource is None:
        raise Unprocessable("This course or section no longer exists.")
    ent = access_service.grant(
        user_id=target.id, resource=resource,
        product_name=data.label.strip() or f"Access granted by {actor.name}", source="admin_grant",
        validity_days=None if fixed else data.validity_days, fixed_ends_at=fixed,
        granted_by=actor.id, now=now)
    period = f"until {fmt_date(fixed)}" if fixed else f"for {data.validity_days} days"
    record(actor, "access.granted",
           f"Gave {target.name} access to {resource['title']} {period}", [target.id])
    db.session.commit()
    return jsonify(entitlement(ent, {resource["id"]: resource})), 201


class DaysIn(CamelModel):
    days: int


@bp.post("/access/<entitlement_id>/extend")
@permission_required("access.grant")
def extend_access(entitlement_id: str):
    days = body(DaysIn).days
    ent, user = find_entitlement(entitlement_id)
    if not 1 <= days <= MAX_GRANT_DAYS:
        raise Unprocessable(f"Enter between 1 and {MAX_GRANT_DAYS} days.")
    if ent.status == "revoked":
        raise Unprocessable("Restore this access before extending it.")
    access_service.extend(ent, days)
    title = (resource_ref(ent.resource_id) or {}).get("title", ent.product_name)
    record(current_user(), "access.extended",
           f"Extended {user.name}’s access to {title} by {days} days", [ent.id])
    db.session.commit()
    return jsonify(entitlement(ent, resource_index()))


@bp.post("/access/<entitlement_id>/revoke")
@permission_required("access.grant")
def revoke_access(entitlement_id: str):
    ent, user = find_entitlement(entitlement_id)
    if ent.status == "revoked":
        raise Unprocessable("This access is already removed.")
    ent.status = "revoked"
    title = (resource_ref(ent.resource_id) or {}).get("title", ent.product_name)
    record(current_user(), "access.revoked", f"Removed {user.name}’s access to {title}", [ent.id])
    db.session.commit()
    return jsonify(entitlement(ent, resource_index()))


@bp.post("/access/<entitlement_id>/restore")
@permission_required("access.grant")
def restore_access(entitlement_id: str):
    ent, user = find_entitlement(entitlement_id)
    if ent.status != "revoked":
        raise Unprocessable("This access is not removed.")
    newer = Entitlement.query.filter(
        Entitlement.id != ent.id, Entitlement.user_id == ent.user_id,
        Entitlement.resource_id == ent.resource_id, Entitlement.status == "active").first()
    if newer:
        raise Unprocessable("The user already has newer access to this content. Extend that instead.")
    ent.status = "active"
    title = (resource_ref(ent.resource_id) or {}).get("title", ent.product_name)
    record(current_user(), "access.restored", f"Restored {user.name}’s access to {title}", [ent.id])
    db.session.commit()
    return jsonify(entitlement(ent, resource_index()))


# --- bulk actions ---------------------------------------------------------------------------

def check_size(user_ids: list[str]) -> None:
    if not user_ids:
        raise Unprocessable("Choose at least one user.")
    if len(user_ids) > MAX_BULK_USERS:
        raise Unprocessable(f"At most {MAX_BULK_USERS} users at a time.")


class BulkAccessIn(CamelModel):
    user_ids: list[str]
    action: str
    resource_id: str
    validity_days: int | None = None
    fixed_ends_at: str | None = None
    label: str = ""


@bp.post("/bulk/access")
@permission_required("access.grant")
def bulk_access():
    data = body(BulkAccessIn)
    actor = current_user()
    check_size(data.user_ids)
    if data.action not in ("grant", "extend", "revoke"):
        raise Unprocessable("Choose what to do.")
    resource = resource_ref(data.resource_id)
    if resource is None:
        raise Unprocessable("Choose a course or section.")
    days = data.validity_days
    if data.action == "extend" and (not days or not 1 <= days <= MAX_GRANT_DAYS):
        raise Unprocessable(f"Enter between 1 and {MAX_GRANT_DAYS} days.")
    now = utcnow()
    fixed = parse_iso(data.fixed_ends_at)
    done, skipped = [], []
    for user_id in data.user_ids:
        target = db.session.get(User, user_id)
        if target is None:
            continue
        if target.is_staff:
            skipped.append({"name": target.name, "reason": "Staff accounts are not changed in bulk"})
            continue
        current = access_service.renewable(user_id, resource["id"])
        if data.action == "grant":
            problem = check_grant(actor, target, days, fixed, now)
            if problem:
                if target.status != "blocked":
                    raise Unprocessable(problem)
                skipped.append({"name": target.name, "reason": "Account is restricted"})
                continue
            access_service.grant(
                user_id=user_id, resource=resource,
                product_name=data.label.strip() or f"Access granted by {actor.name}",
                source="admin_grant", validity_days=None if fixed else days, fixed_ends_at=fixed,
                granted_by=actor.id, now=now)
        elif current is None:
            skipped.append({"name": target.name, "reason": "Has no access to this content"})
            continue
        elif data.action == "extend":
            access_service.extend(current, days, now)
        else:
            current.status = "revoked"
        done.append(target.name)
    if done:
        people = pluralize(len(done), "user")
        period = f"until {fmt_date(fixed)}" if fixed else f"for {days} days"
        summary = {
            "grant": f"Gave {people} access to {resource['title']} {period}",
            "extend": f"Extended {people}’ access to {resource['title']} by {days} days",
            "revoke": f"Removed {people}’ access to {resource['title']}",
        }[data.action]
        record(actor, "access.bulk", summary, data.user_ids)
    db.session.commit()
    return jsonify({"done": done, "skipped": skipped})


class BulkRestrictIn(CamelModel):
    user_ids: list[str]
    restrict: bool
    reason: str = ""


@bp.post("/bulk/restrict")
@permission_required("users.manage")
def bulk_restrict():
    data = body(BulkRestrictIn)
    actor = current_user()
    check_size(data.user_ids)
    if data.restrict and len(data.reason.strip()) < 5:
        raise Unprocessable("Give a short reason (at least 5 characters).")
    done, skipped = [], []
    for user_id in data.user_ids:
        target = db.session.get(User, user_id)
        if target is None:
            continue
        if (target.status == "blocked") == data.restrict:
            skipped.append({"name": target.name,
                            "reason": "Already restricted" if data.restrict else "Not restricted"})
            continue
        problem = check_restriction(actor, target, data.restrict, data.reason)
        if problem:
            skipped.append({"name": target.name, "reason": problem})
            continue
        _set_restricted(actor, target, data.restrict, data.reason)
        done.append(target.name)
    if done:
        people = pluralize(len(done), "user")
        record(actor, "user.bulk_restricted",
               f"Restricted {people}: {data.reason.strip()}" if data.restrict
               else f"Lifted the restriction on {people}", data.user_ids)
    db.session.commit()
    return jsonify({"done": done, "skipped": skipped})


# --- saved groups ---------------------------------------------------------------------------

@bp.get("/batches")
@permission_required("access.grant")
def batches():
    return jsonify([batch(b) for b in UserBatch.query.order_by(UserBatch.created_at.desc())])


class BatchIn(CamelModel):
    name: str
    user_ids: list[str]


@bp.put("/batches/<batch_id>")
@permission_required("access.grant")
def save_batch(batch_id: str):
    data = body(BatchIn)
    if len(data.name.strip()) < 3:
        raise Unprocessable("Give the group a name (3+ characters).")
    check_size(data.user_ids)
    actor = current_user()
    row = db.session.get(UserBatch, batch_id)
    if row is None:
        row = UserBatch(id=batch_id if batch_id.startswith("bat_") else new_id("bat"))
        db.session.add(row)
    row.name = data.name.strip()
    row.user_ids = list(dict.fromkeys(data.user_ids))
    row.created_by = actor.name
    row.created_at = utcnow()
    record(actor, "batch.saved",
           f"Saved the group “{row.name}” ({pluralize(len(row.user_ids), 'user')})", [row.id])
    db.session.commit()
    return jsonify(batch(row))


@bp.delete("/batches/<batch_id>")
@permission_required("access.grant")
def delete_batch(batch_id: str):
    row = db.session.get(UserBatch, batch_id)
    if row is None:
        raise NotFound("This group no longer exists.")
    record(current_user(), "batch.deleted", f"Deleted the group “{row.name}”", [row.id])
    db.session.delete(row)
    db.session.commit()
    return jsonify({"ok": True})


# --- renewals -------------------------------------------------------------------------------

class EntitlementIdsIn(CamelModel):
    entitlement_ids: list[str] = Field(max_length=MAX_BULK_USERS)
    days: int | None = None


@bp.post("/renewals/reminders")
@permission_required("access.grant")
def send_reminders():
    """One email per person, even when several of their courses end."""
    data = body(EntitlementIdsIn)
    actor = current_user()
    done, skipped, sent_ids = [], [], []
    per_person: dict[str, list[Entitlement]] = {}
    for ent_id in data.entitlement_ids:
        ent = db.session.get(Entitlement, ent_id)
        user = db.session.get(User, ent.user_id) if ent else None
        if ent is None or user is None:
            continue
        if user.status == "blocked":
            skipped.append({"name": user.name, "reason": "Account is restricted"})
        elif ent.status == "revoked":
            skipped.append({"name": user.name, "reason": "Access was removed"})
        else:
            per_person.setdefault(user.id, []).append(ent)
            sent_ids.append(ent.id)
    if not sent_ids:
        raise Unprocessable("Nobody to remind in this selection.")
    if not mailer.is_ready():
        raise Unprocessable("Emails are not set up yet (LOGIN.md, section 5.1).")
    index = resource_index()
    from flask import current_app
    site = current_app.config["SITE_URL"]
    for user_id, ents in per_person.items():
        user = db.session.get(User, user_id)
        lines = []
        for ent in ents:
            ref = index.get(ent.resource_id, {})
            lines.append(f"- {ref.get('title', ent.product_name)}: ends {fmt_date(ent.expires_at)}"
                         f" — renew at {site}/courses/{ref.get('slug', '')}#plans")
        mailer.send_email(user.email, "Your course access is ending",
                          f"Hi {user.name},\n\nRenew to keep learning:\n" + "\n".join(lines))
        done.append(user.name)
    record(actor, "access.reminded",
           f"Sent a renewal reminder to {pluralize(len(done), 'person', 'people')}: "
           f"{', '.join(done)}", sent_ids)
    db.session.commit()
    return jsonify({"done": done, "skipped": skipped})


@bp.post("/renewals/extend")
@permission_required("access.grant")
def bulk_extend():
    data = body(EntitlementIdsIn)
    days = data.days or 0
    if not 1 <= days <= MAX_GRANT_DAYS:
        raise Unprocessable(f"Enter between 1 and {MAX_GRANT_DAYS} days.")
    done, skipped, extended = [], [], []
    now = utcnow()
    for ent_id in data.entitlement_ids:
        ent = db.session.get(Entitlement, ent_id)
        user = db.session.get(User, ent.user_id) if ent else None
        if ent is None or user is None:
            continue
        if ent.status == "revoked":
            skipped.append({"name": user.name, "reason": "Access was removed"})
            continue
        access_service.extend(ent, days, now)
        if user.name not in done:
            done.append(user.name)
        extended.append(ent.id)
    if not extended:
        raise Unprocessable("Nothing to extend in this selection.")
    record(current_user(), "access.extended",
           f"Extended access by {days} days for {pluralize(len(done), 'person', 'people')}: "
           f"{', '.join(done)}", extended)
    db.session.commit()
    return jsonify({"done": done, "skipped": skipped})


# --- abandoned carts ------------------------------------------------------------------------

@bp.get("/carts")
@permission_required("users.view")
def carts():
    result: dict[str, list] = {}
    from app.core.clock import iso
    for row in CartItem.query.order_by(CartItem.added_at).all():
        result.setdefault(row.user_id, []).append(
            {"priceId": row.price_id, "productId": row.product_id, "addedAt": iso(row.added_at)})
    return jsonify(result)


class CartOfferIn(CamelModel):
    user_id: str
    percent: int
    days: int
    product_ids: list[str]


@bp.post("/carts/offer")
@permission_required("access.grant")
def cart_offer():
    """A one-use personal code for the plans in a cart (5–30 %, 1–14 days) plus a bell message."""
    data = body(CartOfferIn)
    if not 5 <= data.percent <= 30:
        raise Unprocessable("Offer 5% to 30% off.")
    if not 1 <= data.days <= 14:
        raise Unprocessable("Keep the offer valid for 1 to 14 days.")
    if not data.product_ids:
        raise Unprocessable("This cart is empty.")
    actor = current_user()
    target = find_user(data.user_id)
    from datetime import timedelta
    import secrets
    now = utcnow()
    code = f"CART{secrets.token_hex(3).upper()}"
    row = Coupon(
        id=new_id("cpn_cart"), code=code,
        description=f"{data.percent}% off the courses in your cart", discount_type="percent",
        value=data.percent, product_ids=data.product_ids, user_ids=[target.id],
        starts_at=None, ends_at=now + timedelta(days=data.days), max_redemptions=1,
        show_at_checkout=True, is_active=True, created_at=now,
    )
    db.session.add(row)
    send_broadcast(actor, f"{data.percent}% off the courses in your cart",
                   f"Use code {code} at checkout within {data.days} "
                   f"{'day' if data.days == 1 else 'days'}.", "/cart",
                   {"who": "everyone", "interests": [], "userIds": [target.id]})
    record(actor, "offer.saved",
           f"Sent {target.name} a cart offer ({data.percent}% off, {code})", [target.id, row.id])
    db.session.commit()
    return jsonify(coupon(row, [])), 201


# --- activity log ---------------------------------------------------------------------------

@bp.get("/audit")
@staff_required
def audit_log():
    """Owners see everything; other staff see only reminder entries (for "Last reminder")."""
    actor = current_user()
    query = AuditEntry.query.order_by(AuditEntry.at.desc())
    if not actor.can("admins.manage"):
        query = query.filter(AuditEntry.action == "access.reminded")
    return jsonify([audit(a) for a in query.limit(2000).all()])
