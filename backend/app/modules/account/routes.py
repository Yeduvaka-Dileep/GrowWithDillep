"""`/api/v1/me/*`: the signed-in learner's own account. See docs/api/account.md."""


import secrets
from datetime import timedelta

import pyotp
from flask import Blueprint, jsonify, request
from pydantic import Field

from app.core import storage
from app.core.auth import current_session_id, current_user
from app.core.clock import iso, utcnow
from app.core.errors import ApiError, Conflict, Forbidden, NotFound, Unprocessable
from app.core.http import CamelModel, body
from app.core.ids import new_id
from app.core.passwords import hash_password, password_problem, verify_password
from app.core.sealed import sealed_body
from app.core.tokens import sha256
from app.extensions import db, limiter
from app.models import (
    AuthSession, CartItem, Coupon, Entitlement, MediaAsset, Order, ReferralClaim, Review,
    SavedDownload, User, WishlistItem, email_index,
)
from app.modules.auth.rules import email_problem, normalize_phone
from app.modules.auth.sessions import revoke_all
from app.serializers import order, session_user
from app.services.coupons import redeemed_by

bp = Blueprint("account", __name__, url_prefix="/api/v1/me")
REFERRAL_REWARD_PAISE = 100_00
REFERRAL_REWARD_DAYS = 60
LEARNER_TYPES = {"student", "job_seeker", "working", "other"}
QUALIFICATIONS = {"10th", "12th", "diploma", "graduate", "postgraduate", "other"}


@bp.get("")
def me():
    return jsonify(session_user(current_user()))


class ProfileIn(CamelModel):
    learner_type: str | None = None
    qualification: str | None = None
    state: str | None = Field(default=None, max_length=60)
    city: str | None = Field(default=None, max_length=60)
    target_exam: str | None = Field(default=None, max_length=80)
    interests: list[str] | None = Field(default=None, max_length=12)
    avatar_url: str | None = None
    onboarded_at: str | None = None


class ProfileUpdateIn(CamelModel):
    name: str | None = None
    phone: str | None = None
    email: str | None = None
    current_password: str | None = None
    profile: ProfileIn | None = None


@bp.patch("")
def update_me():
    user = current_user()
    data = sealed_body(ProfileUpdateIn)
    if data.name is not None:
        if len(data.name.strip()) < 2:
            raise Unprocessable("Enter your full name.")
        user.name = data.name
    if data.phone is not None:
        phone = normalize_phone(data.phone)
        if not phone:
            raise Unprocessable("Enter a valid 10-digit mobile number.")
        user.phone = phone
    email = (data.email or "").strip().lower()
    if email and email != user.email:
        if problem := email_problem(email):
            raise Unprocessable(problem)
        if not verify_password(user.password_hash, data.current_password or ""):
            raise Unprocessable("Your current password is not correct.")
        if User.query.filter_by(email_bidx=email_index(email)).first():
            raise Conflict("This email is used by another account.")
        user.email = email
        user.email_verified = False
        from app.modules.auth.routes import send_verification
        send_verification(user)
    if data.profile is not None:
        patch = data.profile.model_dump(by_alias=True, exclude_unset=True)
        if patch.get("learnerType") not in (None, *LEARNER_TYPES):
            raise Unprocessable("Choose what describes you best.")
        if patch.get("qualification") not in (None, *QUALIFICATIONS):
            raise Unprocessable("Choose your qualification.")
        user.profile = {**user.profile, **patch}
    db.session.commit()
    return jsonify(session_user(user))


class PasswordIn(CamelModel):
    current_password: str = ""
    new_password: str


@bp.post("/password")
@limiter.limit("10 per hour")
def change_password():
    """Change (or, for Google-only accounts, set) the password. Other devices are signed out."""
    user = current_user()
    data = sealed_body(PasswordIn)
    if user.password_hash and not verify_password(user.password_hash, data.current_password):
        raise Unprocessable("Your current password is not correct.")
    if user.password_hash and data.new_password == data.current_password:
        raise Unprocessable("Choose a password different from the current one.")
    if problem := password_problem(data.new_password):
        raise Unprocessable(problem)
    user.password_hash = hash_password(data.new_password)
    revoke_all(user, except_session=current_session_id())
    db.session.commit()
    return jsonify(session_user(user))


AVATAR_TYPES = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}


@bp.post("/avatar")
@limiter.limit("20 per hour")
def upload_avatar():
    user = current_user()
    file = request.files.get("file")
    if file is None or file.mimetype not in AVATAR_TYPES:
        raise Unprocessable("Use a JPG, PNG or WebP picture.")
    asset_id = new_id("med")
    key = f"public/avatars/{asset_id}.{AVATAR_TYPES[file.mimetype]}"
    size = storage.save(key, file.stream)
    if size > 2 * 1024 * 1024 or size == 0:
        storage.delete(key)
        raise Unprocessable("The picture must be 2 MB or smaller.")
    db.session.add(MediaAsset(id=asset_id, name=file.filename or "avatar", kind="image",
                              mime_type=file.mimetype, size_bytes=size, storage_key=key,
                              is_public=True, uploaded_by=user.id))
    user.profile = {**user.profile, "avatarUrl": f"/api/v1/media/{asset_id}/preview"}
    db.session.commit()
    return jsonify(session_user(user))


# --- signed-in devices ----------------------------------------------------------------------

def _device_label(agent: str) -> str:
    browser = next((name for key, name in (("Edg/", "Edge"), ("Chrome/", "Chrome"),
                                           ("Firefox/", "Firefox"), ("Safari/", "Safari"))
                    if key in agent), "Browser")
    system = next((name for key, name in (("Android", "Android"), ("iPhone", "iPhone"),
                                          ("iPad", "iPad"), ("Windows", "Windows"),
                                          ("Mac OS", "Mac"), ("Linux", "Linux")) if key in agent),
                  "device")
    return f"{browser} on {system}"


@bp.get("/sessions")
def sessions():
    user = current_user()
    now = utcnow()
    rows = (AuthSession.query
            .filter(AuthSession.user_id == user.id, AuthSession.revoked_at.is_(None),
                    AuthSession.expires_at > now)
            .order_by(AuthSession.last_seen_at.desc()).all())
    return jsonify([{
        "id": s.id, "label": _device_label(s.device), "location": "",
        "lastActiveAt": iso(s.last_seen_at), "isCurrent": s.id == current_session_id(),
    } for s in rows])


@bp.delete("/sessions/<session_id>")
def end_session(session_id: str):
    user = current_user()
    session = db.session.get(AuthSession, session_id)
    if session is None or session.user_id != user.id:
        raise NotFound()
    session.revoked_at = utcnow()
    db.session.commit()
    return jsonify({"ok": True})


@bp.delete("/sessions")
def end_other_sessions():
    user = current_user()
    revoke_all(user, except_session=current_session_id())
    db.session.commit()
    return jsonify({"ok": True})


# --- orders ---------------------------------------------------------------------------------

@bp.get("/orders")
def my_orders():
    user = current_user()
    rows = Order.query.filter_by(user_id=user.id).order_by(Order.created_at.desc()).all()
    return jsonify([order(o) for o in rows])


# --- refer a friend -------------------------------------------------------------------------

def _short_name(name: str) -> str:
    parts = name.split()
    return f"{parts[0]} {parts[1][0]}." if len(parts) > 1 else (parts[0] if parts else "")


def _referral_rows(user: User) -> list[dict]:
    rows = []
    for friend in User.query.filter_by(referred_by=user.id).all():
        claim = db.session.get(ReferralClaim, friend.id)
        claim = claim if claim and claim.inviter_id == user.id else None
        coupon = db.session.get(Coupon, claim.coupon_id) if claim else None
        bought = Order.query.filter_by(user_id=friend.id, status="paid").first() is not None
        rows.append({
            "friendId": friend.id, "name": _short_name(friend.name),
            "joinedAt": iso(friend.created_at),
            "status": "claimed" if claim else "bought" if bought else "joined",
            "couponCode": coupon.code if coupon else None,
        })
    return sorted(rows, key=lambda r: r["joinedAt"], reverse=True)


@bp.get("/referrals")
def referrals():
    user = current_user()
    return jsonify({"code": user.referral_code, "friends": _referral_rows(user),
                    "rewardPaise": REFERRAL_REWARD_PAISE, "rewardDays": REFERRAL_REWARD_DAYS})


@bp.post("/referrals/<friend_id>/claim")
def claim_referral(friend_id: str):
    user = current_user()
    row = next((r for r in _referral_rows(user) if r["friendId"] == friend_id), None)
    if row is None:
        raise Unprocessable("This friend did not join with your link.")
    if row["status"] == "claimed":
        raise Unprocessable("You already claimed this reward.")
    if row["status"] != "bought":
        raise Unprocessable("Your friend has not bought a course yet.")
    now = utcnow()
    coupon = Coupon(
        id=f"ref_{user.id}_{friend_id}"[:40], code=f"THANKS{secrets.token_hex(3).upper()}",
        description=f"Thanks for inviting {row['name']}: ₹{REFERRAL_REWARD_PAISE // 100} off any course",
        discount_type="flat", value=REFERRAL_REWARD_PAISE, product_ids=[], user_ids=[user.id],
        starts_at=None, ends_at=now + timedelta(days=REFERRAL_REWARD_DAYS), max_redemptions=1,
        show_at_checkout=True, is_active=True, created_at=now,
    )
    db.session.add(coupon)
    db.session.add(ReferralClaim(friend_id=friend_id, inviter_id=user.id, coupon_id=coupon.id))
    db.session.commit()
    from app.serializers import coupon as coupon_json
    return jsonify(coupon_json(coupon, redeemed_by(coupon.id))), 201


# --- staff two-factor authentication --------------------------------------------------------

@bp.post("/2fa/setup")
def two_factor_setup():
    user = current_user()
    if not user.is_staff:
        raise Forbidden("Two-step sign-in is for staff accounts.")
    secret = pyotp.random_base32()
    user.totp_secret = secret
    user.totp_enabled = False
    db.session.commit()
    uri = pyotp.TOTP(secret).provisioning_uri(name=user.email, issuer_name="Learning platform admin")
    return jsonify({"secret": secret, "otpauthUrl": uri})


class CodeIn(CamelModel):
    code: str


@bp.post("/2fa/enable")
def two_factor_enable():
    user = current_user()
    if not user.totp_secret or not pyotp.TOTP(user.totp_secret).verify(
            body(CodeIn).code.replace(" ", ""), valid_window=1):
        raise Unprocessable("That code is not correct.")
    codes = [secrets.token_hex(4).upper() for _ in range(10)]
    user.recovery_hashes = [sha256(c) for c in codes]
    user.totp_enabled = True
    db.session.commit()
    return jsonify({"recoveryCodes": codes})


@bp.post("/2fa/disable")
def two_factor_disable():
    user = current_user()
    if not user.totp_enabled or not pyotp.TOTP(user.totp_secret).verify(
            body(CodeIn).code.replace(" ", ""), valid_window=1):
        raise Unprocessable("That code is not correct.")
    user.totp_enabled = False
    user.totp_secret = None
    user.recovery_hashes = []
    db.session.commit()
    return jsonify({"ok": True})


# --- privacy (India DPDP Act 2023): export and delete my data --------------------------------

@bp.get("/export")
@limiter.limit("5 per day")
def export_my_data():
    user = current_user()
    return jsonify({
        "account": {**session_user(user), "emailVerified": user.email_verified},
        "orders": [order(o) for o in Order.query.filter_by(user_id=user.id)],
        "access": [{"resourceId": e.resource_id, "status": e.status, "startsAt": iso(e.starts_at),
                    "expiresAt": iso(e.expires_at), "source": e.source}
                   for e in Entitlement.query.filter_by(user_id=user.id)],
        "reviews": [{"courseId": r.course_id, "rating": r.rating, "text": r.text,
                     "status": r.status} for r in Review.query.filter_by(user_id=user.id)],
        "cart": [{"priceId": c.price_id} for c in CartItem.query.filter_by(user_id=user.id)],
        "wishlist": [w.course_id for w in WishlistItem.query.filter_by(user_id=user.id)],
        "downloads": [d.lesson_id for d in SavedDownload.query.filter_by(user_id=user.id)],
    })


class DeleteIn(CamelModel):
    password: str = ""
    confirm: str


@bp.delete("")
@limiter.limit("5 per day")
def delete_my_account():
    """Erases personal data. Orders stay (tax records) but no longer point to a person."""
    user = current_user()
    data = sealed_body(DeleteIn)
    if user.is_staff:
        raise Forbidden("Staff accounts are removed by the admin.")
    if data.confirm != "DELETE":
        raise ApiError("Type DELETE to confirm.")
    if user.password_hash and not verify_password(user.password_hash, data.password):
        raise Unprocessable("Your password is not correct.")
    anonymous = f"deleted-{user.id}@deleted.invalid"
    user.email = anonymous
    user.name = "Deleted user"
    user.phone = None
    user.profile = {}
    user.password_hash = None
    user.status = "blocked"
    user.blocked_reason = "Account deleted by the user"
    user.token_version += 1
    revoke_all(user)
    for model in (CartItem, WishlistItem, SavedDownload):
        model.query.filter_by(user_id=user.id).delete()
    db.session.commit()
    return jsonify({"ok": True})


