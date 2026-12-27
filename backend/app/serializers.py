"""Rows → JSON in the frontend's shapes (camelCase, ISO dates, money in paise).

Each function matches a TypeScript type in `frontend/src/features/*/types.ts`.
"""

from app.core.clock import iso
from app.core.youtube import youtube_url
from app.models import (
    AuditEntry, BlogPost, Broadcast, Category, Coupon, Course, Entitlement, Exam, JobPosting,
    LegalPage, Lesson, MediaAsset, Order, Price, Product, Prompt, PromptCategory, Review, Section,
    User, UserBatch,
)


def session_user(user: User) -> dict:
    """`User` (auth/types.ts)."""
    return {
        "id": user.id, "name": user.name, "email": user.email, "phone": user.phone,
        "adminRole": user.admin_role, "permissions": user.permissions, "profile": user.profile,
        "createdAt": iso(user.created_at),
    }


def account(user: User) -> dict:
    """`Account` (auth/types.ts), for the admin."""
    return {
        "id": user.id, "name": user.name, "email": user.email, "phone": user.phone,
        "adminRole": user.admin_role, "profile": user.profile, "status": user.status,
        "blockedReason": user.blocked_reason, "createdAt": iso(user.created_at),
        "lastActiveAt": iso(user.last_active_at), "referredBy": user.referred_by,
    }


def category(row: Category) -> dict:
    return {"id": row.id, "name": row.name, "slug": row.slug}


def section(row: Section) -> dict:
    return {"id": row.id, "title": row.title, "slug": row.slug, "path": row.path,
            "visibility": row.visibility}


def lesson(row: Lesson, *, with_links: bool = False) -> dict:
    """`with_links`: staff who edit content also get a lesson's YouTube link. Everyone else receives
    the video only from `/learn`, after the access check."""
    data = {"id": row.id, "title": row.title, "kind": row.kind, "isPreview": row.is_preview}
    if row.duration_min is not None:
        data["durationMin"] = row.duration_min
    if row.pages is not None:
        data["pages"] = row.pages
    if row.kind == "article":
        data["text"] = row.text or ""
    elif video_id := (row.file or {}).get("youtubeId"):
        data["file"] = None
        if with_links:
            data["youtubeUrl"] = youtube_url(video_id)
    else:
        file = row.file or {}
        data["file"] = {
            "mediaId": row.media_id or file.get("mediaId", ""), "name": file.get("name", ""),
            "mimeType": file.get("mimeType", ""), "sizeBytes": file.get("sizeBytes", 0),
            # The API never returns a file URL; lessons open through /learn endpoints.
            "localUrl": None,
        } if (row.file or row.media_id) else None
    return data


def course(row: Course, *, with_links: bool = False) -> dict:
    return {
        "id": row.id, "slug": row.slug, "title": row.title, "subtitle": row.subtitle,
        "description": row.description, "categoryId": row.category_id or "",
        "sectionId": row.section_id,
        "path": row.path, "visibility": row.visibility, "status": row.status, "level": row.level,
        "language": row.language, "imageUrl": row.image_url, "instructor": row.instructor,
        "outcomes": row.outcomes,
        "modules": [
            {"id": m.id, "title": m.title, 
             "lessons": [lesson(item, with_links=with_links) for item in m.lessons]}
            for m in row.modules
        ],
        "rating": row.rating, "ratingCount": row.rating_count,
        "learnersCount": row.learners_count, "isFeatured": row.is_featured,
        "publishedAt": iso(row.published_at), "updatedAt": iso(row.updated_at),
    }


def price(row: Price) -> dict:
    return {
        "id": row.id, "productId": row.product_id, "label": row.label,
        "amountPaise": row.amount_paise, "compareAtPaise": row.compare_at_paise,
        "validityDays": row.validity_days, "fixedEndsAt": iso(row.fixed_ends_at),
        "isRecommended": row.is_recommended,
    }


def product(row: Product) -> dict:
    return {
        "id": row.id, "kind": row.kind, "name": row.name, "description": row.description,
        "resourceIds": row.resource_ids, "prices": [price(p) for p in row.prices],
        "isActive": row.is_active,
    }


def entitlement(row: Entitlement, resources: dict[str, dict]) -> dict:
    resource = resources.get(row.resource_id) or {
        "id": row.resource_id, "type": row.resource_type, "title": row.product_name,
        "slug": "", "path": row.resource_path,
    }
    return {
        "id": row.id, "userId": row.user_id, "resource": resource, "status": row.status,
        "source": row.source, "productName": row.product_name, "startsAt": iso(row.starts_at),
        "expiresAt": iso(row.expires_at), "orderId": row.order_id, "grantedBy": row.granted_by,
    }


def order(row: Order) -> dict:
    return {
        "id": row.id, "userId": row.user_id, "productId": row.product_id,
        "productName": row.product_name, "priceId": row.price_id, "planLabel": row.plan_label,
        "amountPaise": row.amount_paise, "couponCode": row.coupon_code,
        "discountPaise": row.discount_paise, "status": row.status, "createdAt": iso(row.created_at),
        "paymentRef": row.payment_ref, "accessUntil": iso(row.access_until), "refund": row.refund,
        "groupId": row.group_id,
    }


def coupon(row: Coupon, redeemed_by: list[str]) -> dict:
    return {
        "id": row.id, "code": row.code, "description": row.description,
        "discountType": row.discount_type, "value": row.value, "productIds": row.product_ids,
        "userIds": row.user_ids, "startsAt": iso(row.starts_at), "endsAt": iso(row.ends_at),
        "maxRedemptions": row.max_redemptions, "redeemedBy": redeemed_by,
        "showAtCheckout": row.show_at_checkout, "isActive": row.is_active,
        "createdAt": iso(row.created_at),
    }


def exam(row: Exam) -> dict:
    return {
        "id": row.id, "name": row.name, "conductingBody": row.conducting_body,
        "categoryId": row.category_id, "applyStartsAt": iso(row.apply_starts_at),
        "applyEndsAt": iso(row.apply_ends_at), "examDate": iso(row.exam_date),
        "officialUrl": row.official_url, "courseId": row.course_id, "notes": row.notes,
    }


def prompt_category(row: PromptCategory) -> dict:
    return {"id": row.id, "name": row.name, "emoji": row.emoji}


def prompt(row: Prompt) -> dict:
    return {
        "id": row.id, "title": row.title, "summary": row.summary, "categoryId": row.category_id,
        "tools": row.tools, "format": row.format, "body": row.body, "fileName": row.file_name,
        "fileUrl": f"/api/v1/prompts/{row.id}/file" if row.file_media_id else None,
        "linkUrl": row.link_url, "tags": row.tags, "isFeatured": row.is_featured,
        "status": row.status, "uses": row.uses, "createdAt": iso(row.created_at),
        "updatedAt": iso(row.updated_at),
    }


def review(row: Review, course_title: str) -> dict:
    return {
        "id": row.id, "courseId": row.course_id, "courseTitle": course_title,
        "userId": row.user_id, "userName": row.user_name, "rating": row.rating, "text": row.text,
        "status": row.status, "createdAt": iso(row.created_at), "reply": row.reply,
        "moderatedBy": row.moderated_by, "promoted": row.promoted,
    }


def broadcast(row: Broadcast) -> dict:
    return {
        "id": row.id, "title": row.title, "body": row.body, "link": row.link,
        "segment": row.segment, "sentAt": iso(row.sent_at), "sentBy": row.sent_by,
    }


def legal_page(row: LegalPage) -> dict:
    return {"slug": row.slug, "title": row.title, "updatedAt": iso(row.updated_at),
            "sections": row.sections}


def media(row: MediaAsset) -> dict:
    return {
        "id": row.id, "name": row.name, "kind": row.kind, "mimeType": row.mime_type,
        "sizeBytes": row.size_bytes, "status": row.status, "progress": row.progress,
        "previewUrl": f"/api/v1/media/{row.id}/preview" if row.kind == "image" and row.is_public else None,
        "uploadedBy": row.uploaded_by, "createdAt": iso(row.created_at),
    }


def audit(row: AuditEntry) -> dict:
    return {
        "id": row.id, "at": iso(row.at), "actorId": row.actor_id, "actorName": row.actor_name,
        "actorRole": row.actor_role, "action": row.action, "summary": row.summary,
        "targetIds": row.target_ids,
    }


def batch(row: UserBatch) -> dict:
    return {"id": row.id, "name": row.name, "userIds": row.user_ids, "createdBy": row.created_by,
            "createdAt": iso(row.created_at)}


def blog_post(row: BlogPost, *, include_content: bool = True) -> dict:
    data = {
        "id": row.id, "slug": row.slug, "title": row.title, "excerpt": row.excerpt,
        "category": row.category, "tags": row.tags or [], "authorName": row.author_name,
        "readingMinutes": row.reading_minutes, "coverImageUrl": row.cover_image_url,
        "relatedCourseSlug": row.related_course_slug,
        "relatedJobSector": row.related_job_sector, "isFeatured": row.is_featured,
        "status": row.status, "views": row.views, "publishedAt": iso(row.published_at),
        "createdAt": iso(row.created_at), "updatedAt": iso(row.updated_at),
    }
    if include_content:
        data["content"] = row.content
    return data


def job_posting(row: JobPosting) -> dict:
    return {
        "id": row.id, "slug": row.slug, "title": row.title, "organization": row.organization,
        "sector": row.sector, "category": row.category, "jobType": row.job_type,
        "workMode": row.work_mode, "location": row.location, "batches": row.batches or [],
        "qualification": row.qualification, "experience": row.experience,
        "salaryText": row.salary_text, "vacancies": row.vacancies, "applyUrl": row.apply_url,
        "summary": row.summary, "description": row.description, "tags": row.tags or [],
        "relatedCourseSlug": row.related_course_slug, "postedAt": iso(row.posted_at),
        "deadlineAt": iso(row.deadline_at), "isFeatured": row.is_featured, "status": row.status,
        "createdAt": iso(row.created_at), "updatedAt": iso(row.updated_at),
    }
