"""Job notifications endpoints: public Govt & Private jobs + admin CRUD (`site.write` / `content.write`)."""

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
from app.models import JobPosting
from app.serializers import job_posting

bp = Blueprint("jobs", __name__, url_prefix="/api/v1")


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug[:140] or new_id("job")


@bp.get("/jobs")
def list_jobs():
    user = optional_user()
    can_write = bool(user and (user.can("site.write") or user.can("content.write")))
    query = JobPosting.query.order_by(JobPosting.deadline_at.asc(), JobPosting.posted_at.desc())
    if not can_write:
        query = query.filter(JobPosting.status == "published")
    rows = query.all()
    response = jsonify([job_posting(j) for j in rows])
    if not can_write:
        response.headers["Cache-Control"] = "public, max-age=60"
    return response


@bp.get("/jobs/<slug>")
def get_job(slug: str):
    user = optional_user()
    can_write = bool(user and (user.can("site.write") or user.can("content.write")))
    row = JobPosting.query.filter_by(slug=slug).first()
    if row is None or (row.status != "published" and not can_write):
        raise NotFound("This job notification does not exist.")
    return jsonify(job_posting(row))


class JobPostingIn(CamelModel):
    id: str | None = None
    slug: str | None = Field(default=None, max_length=160)
    title: str = Field(min_length=3, max_length=180)
    organization: str = Field(min_length=2, max_length=160)
    sector: str = Field(pattern="^(govt|private)$")
    category: str = Field(min_length=2, max_length=80)
    job_type: str = Field(default="Full-time", max_length=40)
    work_mode: str = Field(default="On-site", max_length=40)
    location: str = Field(default="Pan India", max_length=120)
    batches: list[str] = Field(default_factory=list)
    qualification: str = Field(default="Any Graduate", max_length=120)
    experience: str = Field(default="Fresher", max_length=80)
    salary_text: str = Field(default="", max_length=120)
    vacancies: int | None = Field(default=None, ge=1)
    apply_url: str = Field(min_length=8)
    summary: str = Field(min_length=10, max_length=400)
    description: str = Field(default="")
    tags: list[str] = Field(default_factory=list)
    related_course_slug: str | None = None
    posted_at: str | None = None
    deadline_at: str
    is_featured: bool = False
    status: str = Field(default="published", pattern="^(draft|published)$")


@bp.put("/admin/jobs/<job_id>")
@permission_required("site.write", "content.write")
def save_job(job_id: str):
    data = body(JobPostingIn)
    if not re.fullmatch(r"https?://\S+", data.apply_url.strip()):
        raise Unprocessable("Provide a valid https:// application link.")
    try:
        deadline = parse_iso(data.deadline_at)
    except ValueError as err:
        raise Unprocessable("Enter a valid application deadline date.") from err
    if deadline is None:
        raise Unprocessable("Application deadline is required.")

    row = db.session.get(JobPosting, job_id)
    now = utcnow()
    if row is None:
        row = JobPosting(
            id=job_id if job_id.startswith("job_") else new_id("job"),
            created_at=now,
        )
        db.session.add(row)

    desired_slug = _slugify(data.slug or f"{data.organization}-{data.title}")
    conflict = JobPosting.query.filter(JobPosting.slug == desired_slug, JobPosting.id != row.id).first()
    if conflict is not None:
        desired_slug = f"{desired_slug[:120]}-{row.id[-6:]}"

    row.slug = desired_slug
    row.title = data.title.strip()
    row.organization = data.organization.strip()
    row.sector = data.sector
    row.category = data.category.strip()
    row.job_type = data.job_type.strip()
    row.work_mode = data.work_mode.strip()
    row.location = data.location.strip()
    row.batches = [b.strip() for b in data.batches if b.strip()]
    row.qualification = data.qualification.strip()
    row.experience = data.experience.strip()
    row.salary_text = data.salary_text.strip()
    row.vacancies = data.vacancies
    row.apply_url = data.apply_url.strip()
    row.summary = data.summary.strip()
    row.description = data.description.strip()
    row.tags = [t.strip() for t in data.tags if t.strip()][:10]
    row.related_course_slug = (data.related_course_slug or "").strip() or None
    row.posted_at = parse_iso(data.posted_at) if data.posted_at else (row.posted_at or now)
    row.deadline_at = deadline
    row.is_featured = data.is_featured
    row.status = data.status
    row.updated_at = now
    record(current_user(), "jobs.saved", f"Saved job {row.title} ({row.organization})", [row.id])
    db.session.commit()
    return jsonify(job_posting(row))


@bp.delete("/admin/jobs/<job_id>")
@permission_required("site.write", "content.write")
def delete_job(job_id: str):
    row = db.session.get(JobPosting, job_id)
    if row is None:
        raise NotFound("Job notification not found.")
    title = row.title
    db.session.delete(row)
    record(current_user(), "jobs.deleted", f"Deleted job {title}", [job_id])
    db.session.commit()
    return jsonify({"deleted": True})
