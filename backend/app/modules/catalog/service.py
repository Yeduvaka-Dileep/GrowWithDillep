"""Saving a course together with its plans (one product per paid course)."""

from app.core.clock import parse_iso, utcnow
from app.core.errors import Forbidden, NotFound, Unprocessable
from app.core.ids import new_id
from app.core.youtube import youtube_id
from app.extensions import db
from app.models import Category, Course, CourseModule, Lesson, MediaAsset, Price, Product, User

SECTION_ID = "sec_courses"
STATUS_LABEL = {"draft": "Draft", "published": "Published", "archived": "Disabled"}


def assert_can_manage(visibility: str, actor: User) -> None:
    """Free resources: admin and co-admins only (`resources.manage`)."""
    if visibility == "public" and not actor.can("resources.manage"):
        raise Forbidden("Only the admin and co-admins can manage free resources.")


def product_for_course(course_id: str) -> Product | None:
    for product in Product.query.filter_by(kind="course").all():
        if course_id in (product.resource_ids or []):
            return product
    return None


def plan_problem(draft) -> str | None:
    if draft.visibility != "paid":
        return None
    if draft.status == "published" and not draft.plans:
        return "Add at least one plan (price) before publishing a paid course."
    if any(p.amount_paise <= 0 for p in draft.plans):
        return "Every plan needs a price above ₹0."
    if sum(1 for p in draft.plans if p.is_recommended) > 1:
        return "Only one plan can be marked “Best value”."
    for p in draft.plans:
        if p.compare_at_paise is not None and p.compare_at_paise <= p.amount_paise:
            return f"{p.label}: the original price must be more than the price."
        if p.validity_days is None and not p.fixed_ends_at:
            return f"{p.label}: choose the number of days or the last day of access."
    return None


def _free_id(model, wanted: str, prefix: str) -> str:
    """Client ids are only unique inside one course; reuse one only if no other row has it."""
    with db.session.no_autoflush:
        taken = wanted and db.session.get(model, wanted) is not None
    return new_id(prefix) if not wanted or taken else wanted


def _apply_modules(course: Course, modules) -> None:
    existing_modules = {m.id: m for m in course.modules}
    new_modules = []
    for m_index, m in enumerate(modules):
        module = existing_modules.get(m.id) or CourseModule(
            id=_free_id(CourseModule, m.id, "mod"), course_id=course.id
        )
        module.title = m.title.strip()
        module.position = m_index
        existing_lessons = {lesson.id: lesson for lesson in module.lessons}
        lessons = []
        for l_index, item in enumerate(m.lessons):
            lesson = existing_lessons.get(item.id) or Lesson(
                id=_free_id(Lesson, item.id, "les"), course_id=course.id
            )
            lesson.course_id = course.id
            lesson.title = item.title.strip()
            lesson.kind = item.kind
            lesson.duration_min = item.duration_min
            lesson.pages = item.pages
            lesson.is_preview = item.is_preview
            lesson.position = l_index
            video_id = youtube_id(item.youtube_url) if item.kind == "video" else None
            if video_id:
                lesson.file, lesson.media_id, lesson.text = {"youtubeId": video_id}, None, None
            elif item.kind == "article":
                lesson.text, lesson.file, lesson.media_id = item.text or "", None, None
            elif item.file and item.file.media_id:
                media = db.session.get(MediaAsset, item.file.media_id)
                lesson.media_id = item.file.media_id
                lesson.file = {
                    "mediaId": item.file.media_id,
                    "name": media.name if media else item.file.name,
                    "mimeType": media.mime_type if media else item.file.mime_type,
                    "sizeBytes": media.size_bytes if media else item.file.size_bytes,
                }
                lesson.text = None
            else:
                lesson.file, lesson.media_id, lesson.text = None, None, None
            lessons.append(lesson)
        module.lessons = lessons
        new_modules.append(module)
    course.modules = new_modules


def save_course(draft, actor: User) -> Course:
    assert_can_manage(draft.visibility, actor)
    clash = Course.query.filter(Course.slug == draft.slug, Course.id != (draft.id or "")).first()
    if clash:
        raise Unprocessable("Another course already uses this web address (slug).")
    existing = db.session.get(Course, draft.id) if draft.id else None
    if draft.id and existing is None:
        raise NotFound("This course no longer exists.")
    if existing:
        assert_can_manage(existing.visibility, actor)
    if problem := plan_problem(draft):
        raise Unprocessable(problem)
    is_paid_course = draft.visibility == "paid"
    if is_paid_course and draft.status == "published" and not any(m.lessons for m in draft.modules):
        raise Unprocessable("Add at least one lesson before publishing.")
    # Free resources may leave the category out.
    if (is_paid_course or draft.category_id) and db.session.get(Category, draft.category_id) is None:
        raise Unprocessable("Choose a category.")

    now = utcnow()
    course = existing
    if course is None:
        course_id = new_id("crs")
        course = Course(id=course_id, section_id=SECTION_ID, path=f"/{SECTION_ID}/{course_id}/",
                        rating=0, rating_count=0, learners_count=0, published_at=now,
                        created_at=now)
        db.session.add(course)
    course.slug = draft.slug
    course.title = draft.title.strip()
    course.subtitle = draft.subtitle.strip()
    course.description = [p.strip() for p in draft.description if p.strip()]
    course.category_id = draft.category_id or None
    course.visibility = draft.visibility
    if draft.status == "published" and course.status != "published" and existing:
        course.published_at = course.published_at or now
    course.status = draft.status
    course.level = draft.level
    course.language = draft.language.strip() or "English"
    course.image_url = draft.image_url or None
    course.instructor = draft.instructor.model_dump()
    course.outcomes = [o.strip() for o in draft.outcomes if o.strip()]
    course.is_featured = draft.is_featured
    course.updated_at = now
    _apply_modules(course, draft.modules)

    current = product_for_course(course.id)
    if course.visibility == "paid" or current:
        product = current or Product(id=f"prd_{course.id.removeprefix('crs_')}", kind="course",
                                     resource_ids=[course.id])
        if current is None:
            db.session.add(product)
        product.name = course.title
        product.description = course.subtitle
        product.resource_ids = [course.id]
        is_paid = course.visibility == "paid"
        product.is_active = is_paid and bool(draft.plans)
        if is_paid:
            existing_prices = {p.id: p for p in product.prices}
            prices = []
            for index, plan in enumerate(draft.plans):
                price = existing_prices.get(plan.id or "") or Price(id=new_id("pri"),
                                                                  product_id=product.id)
                price.label = plan.label.strip()
                price.amount_paise = plan.amount_paise
                price.compare_at_paise = plan.compare_at_paise
                price.validity_days = None if plan.fixed_ends_at else plan.validity_days
                price.fixed_ends_at = parse_iso(plan.fixed_ends_at) if plan.fixed_ends_at else None
                price.is_recommended = plan.is_recommended
                price.position = index
                prices.append(price)
            product.prices = prices
    return course


def delete_course(course: Course) -> None:
    for product in Product.query.filter_by(kind="course").all():
        if course.id in (product.resource_ids or []):
            product.resource_ids = [r for r in product.resource_ids if r != course.id]
            if not product.resource_ids:
                product.is_active = False
    db.session.delete(course)
