"""Blog endpoints: public articles (with view tracking for trending) + admin CRUD (`content.write` / `site.write`)."""

import re
from pydantic import Field

from flask import Blueprint, jsonify

from app.core.audit import record
from app.core.auth import current_user, optional_user, permission_required
from app.core.clock import parse_iso, utcnow
from app.core.errors import NotFound, Unprocessable
from app.core.http import CamelModel, body
from app.core.ids import new_id
from app.extensions import db
from app.models import BlogPost
from app.serializers import blog_post

bp = Blueprint("blog", __name__, url_prefix="/api/v1")


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug[:140] or new_id("post")


@bp.get("/blog")
def list_posts():
    user = optional_user()
    can_write = bool(user and (user.can("content.write") or user.can("site.write")))
    query = BlogPost.query.order_by(BlogPost.is_featured.desc(), BlogPost.published_at.desc())
    if not can_write:
        query = query.filter(BlogPost.status == "published")
    rows = query.all()
    response = jsonify([blog_post(p, include_content=False) for p in rows])
    if not can_write:
        response.headers["Cache-Control"] = "public, max-age=60"
    return response


@bp.get("/blog/<slug>")
def get_post(slug: str):
    user = optional_user()
    can_write = bool(user and (user.can("content.write") or user.can("site.write")))
    row = BlogPost.query.filter_by(slug=slug).first()
    if row is None or (row.status != "published" and not can_write):
        raise NotFound("This article does not exist.")
    if row.status == "published":
        row.views = (row.views or 0) + 1
        db.session.commit()
    return jsonify(blog_post(row, include_content=True))


class BlogPostIn(CamelModel):
    id: str | None = None
    slug: str | None = Field(default=None, max_length=160)
    title: str = Field(min_length=3, max_length=200)
    excerpt: str = Field(min_length=10, max_length=400)
    content: str = Field(min_length=20)
    category: str = Field(min_length=2, max_length=80)
    tags: list[str] = Field(default_factory=list)
    author_name: str = Field(default="GrowWithDillep Team", max_length=120)
    reading_minutes: int = Field(default=5, ge=1, le=60)
    cover_image_url: str | None = None
    related_course_slug: str | None = None
    related_job_sector: str | None = None
    is_featured: bool = False
    status: str = Field(default="published", pattern="^(draft|published)$")
    published_at: str | None = None


@bp.put("/admin/blog/<post_id>")
@permission_required("content.write", "site.write")
def save_post(post_id: str):
    data = body(BlogPostIn)
    row = db.session.get(BlogPost, post_id)
    now = utcnow()
    if row is None:
        row = BlogPost(
            id=post_id if post_id.startswith("blg_") else new_id("blg"),
            created_at=now,
        )
        db.session.add(row)
    desired_slug = _slugify(data.slug or data.title)
    conflict = BlogPost.query.filter(BlogPost.slug == desired_slug, BlogPost.id != row.id).first()
    if conflict is not None:
        raise Unprocessable("Another article already uses this URL slug.")
    row.slug = desired_slug
    row.title = data.title.strip()
    row.excerpt = data.excerpt.strip()
    row.content = data.content.strip()
    row.category = data.category.strip()
    row.tags = [t.strip() for t in data.tags if t.strip()][:10]
    row.author_name = data.author_name.strip() or "GrowWithDillep Team"
    row.reading_minutes = data.reading_minutes
    row.cover_image_url = (data.cover_image_url or "").strip() or None
    row.related_course_slug = (data.related_course_slug or "").strip() or None
    row.related_job_sector = data.related_job_sector if data.related_job_sector in {"govt", "private"} else None
    row.is_featured = data.is_featured
    row.status = data.status
    row.published_at = parse_iso(data.published_at) if data.published_at else (row.published_at or now)
    row.updated_at = now
    record(current_user(), "blog.saved", f"Saved article {row.title}", [row.id])
    db.session.commit()
    return jsonify(blog_post(row, include_content=True))


@bp.delete("/admin/blog/<post_id>")
@permission_required("content.write", "site.write")
def delete_post(post_id: str):
    row = db.session.get(BlogPost, post_id)
    if row is None:
        raise NotFound("Article not found.")
    title = row.title
    db.session.delete(row)
    record(current_user(), "blog.deleted", f"Deleted article {title}", [post_id])
    db.session.commit()
    return jsonify({"deleted": True})
