"""Fills the database.

* `flask seed`: what a real site needs on day one: the staff accounts from the environment
  (LOGIN.md §9), categories, site settings and homepage, legal pages, Prompt studio, the exam
  calendar and the WELCOME20 offer.
* `flask seed --demo`: also sample courses with plans, demo learners, orders, access, carts,
  reviews and messages, for local testing. Never run it on the production database.

Dates in the JSON files were exported relative to EXPORTED_AT; they are shifted to "now" so a
fresh database always has open applications, expiring access and so on.
Safe to run twice: existing rows are left as they are.
"""

import json
from datetime import timedelta
from pathlib import Path

from flask import current_app

from app.core.clock import iso, parse_iso, utcnow
from app.core.passwords import hash_password
from app.extensions import db
from app.models import (
    BlogPost, Broadcast, CartItem, Category, Coupon, CouponRedemption, Course, CourseModule,
    Entitlement, Exam, ExamReminder, JobPosting, LegalPage, Lesson, Order, Price, Product, Prompt,
    PromptCategory, Review, Section, SiteSetting, User, WishlistItem, email_index,
    make_referral_code,
)

DATA = Path(__file__).parent / "data"
EXPORTED_AT = parse_iso("2026-12-11T11:59:38.270Z")
DEMO_STAFF_IDS = {"usr_admin", "usr_coadmin"}


def _load(name: str):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def _shift(value, delta: timedelta):
    """Moves every ISO date string in a JSON value by `delta`."""
    if isinstance(value, dict):
        return {k: _shift(v, delta) for k, v in value.items()}
    if isinstance(value, list):
        return [_shift(v, delta) for v in value]
    if isinstance(value, str) and len(value) >= 20 and value[4] == "-" and value[10] == "T":
        try:
            return iso(parse_iso(value) + delta)
        except ValueError:
            return value
    return value


def _date(value):
    return parse_iso(value) if value else None


def log(message: str) -> None:
    print(f"  {message}")


# --- staff ----------------------------------------------------------------------------------

def _ensure_staff(name: str, email: str, password: str, role: str) -> User | None:
    if not email or not password:
        return None
    user = User.query.filter_by(email_bidx=email_index(email)).first()
    if user is None:
        user = User(id=f"usr_{'owner' if role == 'owner' else 'staff'}_{email_index(email)[:8]}")
        user.email = email
        user.name = name or email.split("@")[0].split(".")[0].title()
        user.phone = None
        user.profile = {}
        # Seed passwords skip the strength rule (they come from the operator); change them
        # before launch (LOGIN.md §11).
        user.password_hash = hash_password(password)
        user.referral_code = make_referral_code(user.id, user.name)
        db.session.add(user)
        log(f"created {role} {email}")
    elif user.admin_role != role and user.admin_role != "owner":
        log(f"{email}: role set to {role}")
    else:
        log(f"{email}: already exists (password unchanged)")
    user.admin_role = role if user.admin_role != "owner" else "owner"
    user.email_verified = True
    user.status = "active"
    return user


def seed_staff() -> User | None:
    config = current_app.config
    owner = _ensure_staff(config["SEED_ADMIN_NAME"], config["SEED_ADMIN_EMAIL"],
                          config["SEED_ADMIN_PASSWORD"], "owner")
    if owner is None:
        log("SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set: no admin created")
    for name, email, password in config["SEED_COADMINS"]:
        _ensure_staff(name, email, password, "co_admin")
    db.session.flush()
    return owner


# --- base content ---------------------------------------------------------------------------

def seed_base(delta: timedelta) -> None:
    for i, c in enumerate(_load("categories")):
        if db.session.get(Category, c["id"]) is None:
            db.session.add(Category(id=c["id"], name=c["name"], slug=c["slug"], position=i))
    for s in _load("sections"):
        if db.session.get(Section, s["id"]) is None:
            db.session.add(Section(**s))
    config = _load("site_config")
    for key, value in config.items():
        if db.session.get(SiteSetting, key) is None:
            db.session.add(SiteSetting(key=key, value=_shift(value, delta), updated_by="seed"))
    for page in _load("legal_pages"):
        if db.session.get(LegalPage, page["slug"]) is None:
            db.session.add(LegalPage(slug=page["slug"], title=page["title"],
                                     sections=page["sections"], updated_at=utcnow()))
    for i, c in enumerate(_load("prompt_categories")):
        if db.session.get(PromptCategory, c["id"]) is None:
            db.session.add(PromptCategory(id=c["id"], name=c["name"], emoji=c["emoji"], position=i))
    for p in _shift(_load("prompts"), delta):
        if db.session.get(Prompt, p["id"]) is None:
            db.session.add(Prompt(
                id=p["id"], title=p["title"], summary=p["summary"], category_id=p["categoryId"],
                tools=p["tools"], format=p["format"], body=p["body"], file_name=p["fileName"],
                link_url=p["linkUrl"], tags=p["tags"], is_featured=p["isFeatured"],
                status=p["status"], uses=p["uses"], created_at=_date(p["createdAt"]),
                updated_at=_date(p["updatedAt"])))
    for e in _shift(_load("exams"), delta):
        if db.session.get(Exam, e["id"]) is None:
            db.session.add(Exam(
                id=e["id"], name=e["name"], conducting_body=e["conductingBody"],
                category_id=e["categoryId"], apply_starts_at=_date(e["applyStartsAt"]),
                apply_ends_at=_date(e["applyEndsAt"]), exam_date=_date(e["examDate"]),
                official_url=e["officialUrl"], course_id=e["courseId"], notes=e["notes"]))
    for b in _shift(_load("blog_posts"), delta):
        if db.session.get(BlogPost, b["id"]) is None:
            pub = _date(b["publishedAt"]) or utcnow()
            db.session.add(BlogPost(
                id=b["id"], slug=b["slug"], title=b["title"], excerpt=b["excerpt"],
                content=b["content"], category=b["category"], tags=b["tags"],
                author_name=b["authorName"], reading_minutes=b["readingMinutes"],
                related_course_slug=b.get("relatedCourseSlug"),
                related_job_sector=b.get("relatedJobSector"), is_featured=b["isFeatured"],
                status=b["status"], views=b.get("views", 0), published_at=pub,
                created_at=pub, updated_at=pub))
    for j in _shift(_load("jobs"), delta):
        if db.session.get(JobPosting, j["id"]) is None:
            posted = _date(j["postedAt"]) or utcnow()
            db.session.add(JobPosting(
                id=j["id"], slug=j["slug"], title=j["title"], organization=j["organization"],
                sector=j["sector"], category=j["category"], job_type=j["jobType"],
                work_mode=j["workMode"], location=j["location"], batches=j["batches"],
                qualification=j["qualification"], experience=j["experience"],
                salary_text=j["salaryText"], vacancies=j.get("vacancies"),
                apply_url=j["applyUrl"], summary=j["summary"], description=j["description"],
                tags=j["tags"], related_course_slug=j.get("relatedCourseSlug"),
                posted_at=posted, deadline_at=_date(j["deadlineAt"]) or utcnow(),
                is_featured=j["isFeatured"], status=j["status"], created_at=posted,
                updated_at=posted))
    welcome = next(c for c in _load("demo/coupons") if c["code"] == "WELCOME20")
    if Coupon.query.filter_by(code="WELCOME20").first() is None:
        db.session.add(_coupon(_shift({**welcome, "redeemedBy": []}, delta)))
    log("site settings, categories, legal pages, prompts, exams and WELCOME20 ready")


def _coupon(c: dict) -> Coupon:
    return Coupon(
        id=c["id"], code=c["code"], description=c["description"],
        discount_type=c["discountType"], value=c["value"], product_ids=c["productIds"],
        user_ids=c["userIds"], starts_at=_date(c["startsAt"]), ends_at=_date(c["endsAt"]),
        max_redemptions=c["maxRedemptions"], show_at_checkout=c["showAtCheckout"],
        is_active=c["isActive"], created_at=_date(c["createdAt"]))


# --- demo data ------------------------------------------------------------------------------

def seed_courses(delta: timedelta) -> None:
    for c in _shift(_load("courses"), delta):
        if db.session.get(Course, c["id"]) is not None:
            continue
        course = Course(
            id=c["id"], slug=c["slug"], title=c["title"], subtitle=c["subtitle"],
            description=c["description"], category_id=c["categoryId"], section_id=c["sectionId"],
            path=c["path"], visibility=c["visibility"], status=c["status"], level=c["level"],
            language=c["language"], image_url=c["imageUrl"], instructor=c["instructor"],
            outcomes=c["outcomes"], rating=c["rating"], rating_count=c["ratingCount"],
            learners_count=c["learnersCount"], is_featured=c["isFeatured"],
            published_at=_date(c["publishedAt"]), updated_at=_date(c["updatedAt"]))
        for mi, m in enumerate(c["modules"]):
            module = CourseModule(id=m["id"], course_id=course.id, title=m["title"], position=mi)
            for li, item in enumerate(m["lessons"]):
                file = item.get("file")
                module.lessons.append(Lesson(
                    id=item["id"], course_id=course.id, title=item["title"], kind=item["kind"],
                    duration_min=item.get("durationMin"), pages=item.get("pages"),
                    is_preview=item["isPreview"], media_id=file["mediaId"] if file else None,
                    file={k: file[k] for k in ("mediaId", "name", "mimeType", "sizeBytes")}
                    if file else None, text=item.get("text"), position=li))
            course.modules.append(module)
        db.session.add(course)
    for p in _shift(_load("products"), delta):
        if db.session.get(Product, p["id"]) is not None:
            continue
        product = Product(id=p["id"], kind=p["kind"], name=p["name"], description=p["description"],
                          resource_ids=p["resourceIds"], is_active=p["isActive"])
        for i, price in enumerate(p["prices"]):
            product.prices.append(Price(
                id=price["id"], label=price["label"], amount_paise=price["amountPaise"],
                compare_at_paise=price["compareAtPaise"], validity_days=price["validityDays"],
                fixed_ends_at=_date(price["fixedEndsAt"]), is_recommended=price["isRecommended"],
                position=i))
        db.session.add(product)
    log("sample courses and plans ready")


def seed_demo(delta: timedelta, owner: User | None) -> None:
    staff_id = owner.id if owner else None
    remap = {sid: staff_id for sid in DEMO_STAFF_IDS}
    for a in _shift(_load("demo/accounts"), delta):
        if a["id"] in DEMO_STAFF_IDS or db.session.get(User, a["id"]) is not None:
            continue
        user = User(id=a["id"], status=a["status"], blocked_reason=a["blockedReason"],
                    created_at=_date(a["createdAt"]), last_active_at=_date(a["lastActiveAt"]),
                    referred_by=a.get("referredBy"), email_verified=True)
        user.email = a["email"]
        user.name = a["name"]
        user.phone = a["phone"]
        user.profile = a["profile"]
        user.password_hash = hash_password(a["password"])
        user.referral_code = make_referral_code(user.id, user.name)
        db.session.add(user)
    db.session.flush()
    for o in _shift(_load("demo/orders"), delta):
        if db.session.get(Order, o["id"]) is None and db.session.get(User, o["userId"]):
            db.session.add(Order(
                id=o["id"], user_id=o["userId"], product_id=o["productId"],
                product_name=o["productName"], price_id=o["priceId"], plan_label=o["planLabel"],
                amount_paise=o["amountPaise"], coupon_code=o["couponCode"],
                discount_paise=o["discountPaise"], status=o["status"],
                payment_ref=o["paymentRef"], access_until=_date(o["accessUntil"]),
                refund=o["refund"], group_id=o.get("groupId"), created_at=_date(o["createdAt"])))
    for e in _shift(_load("demo/entitlements"), delta):
        if db.session.get(Entitlement, e["id"]) is None and db.session.get(User, e["userId"]):
            db.session.add(Entitlement(
                id=e["id"], user_id=e["userId"], resource_id=e["resource"]["id"],
                resource_type=e["resource"]["type"], resource_path=e["resource"]["path"],
                status=e["status"], source=e["source"], product_name=e["productName"],
                starts_at=_date(e["startsAt"]), expires_at=_date(e["expiresAt"]),
                order_id=e["orderId"], granted_by=remap.get(e.get("grantedBy"), e.get("grantedBy"))))
    for c in _shift(_load("demo/coupons"), delta):
        if c["code"] == "WELCOME20" or Coupon.query.filter_by(code=c["code"]).first():
            continue
        db.session.add(_coupon(c))
    db.session.flush()
    for c in _shift(_load("demo/coupons"), delta):
        coupon = Coupon.query.filter_by(code=c["code"]).first()
        for user_id in c["redeemedBy"]:
            if db.session.get(User, user_id) and not CouponRedemption.query.filter_by(
                    coupon_id=coupon.id, user_id=user_id).first():
                db.session.add(CouponRedemption(coupon_id=coupon.id, user_id=user_id))
    for r in _shift(_load("demo/reviews"), delta):
        if db.session.get(Review, r["id"]) is None and db.session.get(User, r["userId"]):
            db.session.add(Review(
                id=r["id"], course_id=r["courseId"], user_id=r["userId"], user_name=r["userName"],
                rating=r["rating"], text=r["text"], status=r["status"], reply=r["reply"],
                moderated_by=r["moderatedBy"], promoted=r["promoted"],
                created_at=_date(r["createdAt"])))
    carts = _shift(_load("demo/carts"), delta)
    for user_id, items in carts["carts"].items():
        if not db.session.get(User, user_id):
            continue
        for item in items:
            if db.session.get(CartItem, (user_id, item["productId"])) is None:
                db.session.add(CartItem(user_id=user_id, product_id=item["productId"],
                                        price_id=item["priceId"], added_at=_date(item["addedAt"])))
    for user_id, course_ids in carts["wishlists"].items():
        for course_id in course_ids:
            if db.session.get(User, user_id) and db.session.get(
                    WishlistItem, (user_id, course_id)) is None:
                db.session.add(WishlistItem(user_id=user_id, course_id=course_id))
    for user_id, exam_ids in _load("demo/exam_reminders").items():
        for exam_id in exam_ids:
            if db.session.get(User, user_id) and db.session.get(Exam, exam_id) and \
                    db.session.get(ExamReminder, (user_id, exam_id)) is None:
                db.session.add(ExamReminder(user_id=user_id, exam_id=exam_id))
    sender = owner.name if owner else "Admin"
    for bid, title, text, link, interests, days in (
        ("bc_ssc_mock", "Free SSC CGL mock test this Sunday",
         "Full-length Tier 1 mock at 10 AM with an all-India rank. Open to every learner.",
         "/exams", ["cat_govt"], 1),
        ("bc_welcome", "New: Prompt studio — free AI prompts",
         "Ready-to-use prompts for study plans, notes, interviews and more. Copy one in a tap.",
         "/prompts", [], 3),
    ):
        if db.session.get(Broadcast, bid) is None:
            db.session.add(Broadcast(
                id=bid, title=title, body=text, link=link, sent_by=sender,
                segment={"who": "everyone", "interests": interests, "userIds": []},
                sent_at=utcnow() - timedelta(days=days)))
    log("demo learners (password Demo@1234), orders, access, offers, reviews and carts ready")


def run(demo: bool) -> None:
    delta = utcnow() - EXPORTED_AT
    owner = seed_staff()
    seed_base(delta)
    if demo:
        seed_courses(delta)
        db.session.flush()
        seed_demo(delta, owner)
    db.session.commit()
