"""Prompt studio: `/api/v1/prompts*` (public) and `/api/v1/admin/prompts*` (`content.write`).
See docs/api/prompts.md."""

import re

from flask import Blueprint, jsonify, send_file
from pydantic import Field

from app.core import storage
from app.core.audit import record
from app.core.auth import current_user, optional_user, permission_required
from app.core.clock import utcnow
from app.core.errors import NotFound, Unprocessable
from app.core.http import CamelModel, body
from app.core.ids import new_id
from app.extensions import db, limiter
from app.models import MediaAsset, Prompt, PromptCategory
from app.serializers import prompt, prompt_category

bp = Blueprint("prompts", __name__, url_prefix="/api/v1")
TOOLS = {"any", "chatgpt", "claude", "gemini", "copilot", "midjourney"}


@bp.get("/prompts")
def list_prompts():
    user = optional_user()
    query = Prompt.query.order_by(Prompt.created_at.desc())
    if not (user and user.can("content.write")):
        query = query.filter(Prompt.status == "published")
    return jsonify({
        "categories": [prompt_category(c) for c in
                       PromptCategory.query.order_by(PromptCategory.position)],
        "prompts": [prompt(p) for p in query.all()],
    })


@bp.post("/prompts/<prompt_id>/use")
@limiter.limit("60 per minute")
def use_prompt(prompt_id: str):
    """Every copy / open counts as a use (drives "Most used"). Signed-in learners only."""
    current_user()
    row = db.session.get(Prompt, prompt_id)
    if row is None or row.status != "published":
        raise NotFound("This prompt does not exist.")
    row.uses = (row.uses or 0) + 1
    db.session.commit()
    return jsonify({"uses": row.uses})


@bp.get("/prompts/<prompt_id>/file")
def prompt_file(prompt_id: str):
    current_user()
    row = db.session.get(Prompt, prompt_id)
    asset = db.session.get(MediaAsset, row.file_media_id) if row and row.file_media_id else None
    path = storage.path_of(asset.storage_key) if asset and asset.storage_key else None
    if path is None or row.status != "published":
        raise NotFound("This file is not available.")
    return send_file(path, mimetype=asset.mime_type, as_attachment=True,
                     download_name=row.file_name or asset.name)


class PromptIn(CamelModel):
    title: str = ""
    summary: str = ""
    category_id: str = ""
    tools: list[str] = Field(default_factory=list)
    format: str
    body: str = ""
    file_name: str | None = None
    file_media_id: str | None = None
    link_url: str | None = None
    tags: list[str] = Field(default_factory=list)
    is_featured: bool = False
    status: str = "draft"


def prompt_problem(data: PromptIn) -> str | None:
    """Port of frontend `promptProblem`."""
    if not (5 <= len(data.title.strip()) and len(data.title) <= 100):
        return "Give the prompt a title of 5 to 100 characters."
    if not (10 <= len(data.summary.strip()) and len(data.summary) <= 240):
        return "Describe what the prompt does in 10 to 240 characters."
    if db.session.get(PromptCategory, data.category_id) is None:
        return "Choose a category."
    if not data.tools or any(t not in TOOLS for t in data.tools):
        return "Pick at least one AI tool (or “Any AI”)."
    if data.format not in ("text", "pdf", "doc", "link"):
        return "Choose how the prompt is shared."
    if data.format == "text" and len(data.body.strip()) < 20:
        return "Write the prompt text (at least 20 characters)."
    if len(data.body) > 8000:
        return "Keep the prompt under 8000 characters."
    if data.format in ("pdf", "doc") and not data.file_name:
        return "Upload the PDF or document."
    if data.format == "link" and not re.fullmatch(r"https://\S+", data.link_url or ""):
        return "Add the document link with a full https:// address."
    if len(data.tags) > 8:
        return "Use at most 8 tags."
    if data.status not in ("draft", "published"):
        return "Choose draft or published."
    return None


@bp.put("/admin/prompts/<prompt_id>")
@permission_required("content.write")
def save_prompt(prompt_id: str):
    data = body(PromptIn)
    if problem := prompt_problem(data):
        raise Unprocessable(problem)
    row = db.session.get(Prompt, prompt_id)
    created = row is None
    now = utcnow()
    if created:
        row = Prompt(id=prompt_id if re.fullmatch(r"[\w-]{3,40}", prompt_id) else new_id("prm"),
                     uses=0, created_at=now)
        db.session.add(row)
    is_file = data.format in ("pdf", "doc")
    row.title = data.title.strip()
    row.summary = data.summary.strip()
    row.category_id = data.category_id
    row.tools = list(dict.fromkeys(data.tools))
    row.format = data.format
    row.body = data.body.strip()
    row.file_name = data.file_name if is_file else None
    if is_file and data.file_media_id:
        row.file_media_id = data.file_media_id
    elif not is_file:
        row.file_media_id = None
    row.link_url = (data.link_url or "").strip() or None if data.format == "link" else None
    row.tags = list(dict.fromkeys(t.strip().lower() for t in data.tags if t.strip()))
    row.is_featured = data.is_featured
    row.status = data.status
    row.updated_at = now
    record(current_user(), "prompt.saved",
           f"{'Added' if created else 'Edited'} the prompt “{row.title}”", [row.id])
    db.session.commit()
    return jsonify(prompt(row))


@bp.delete("/admin/prompts/<prompt_id>")
@permission_required("content.write")
def delete_prompt(prompt_id: str):
    row = db.session.get(Prompt, prompt_id)
    if row is None:
        raise NotFound("This prompt no longer exists.")
    record(current_user(), "prompt.deleted", f"Deleted the prompt “{row.title}”", [row.id])
    db.session.delete(row)
    db.session.commit()
    return jsonify({"ok": True})


def category_id_for(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return f"pc_{slug or 'category'}"


class CategoryIn(CamelModel):
    name: str
    emoji: str = ""


@bp.post("/admin/prompts/categories")
@permission_required("content.write")
def add_category():
    data = body(CategoryIn)
    name = data.name.strip()
    if not 2 <= len(name) <= 40:
        raise Unprocessable("Category names are 2 to 40 characters.")
    cid = category_id_for(name)
    clash = any(c.id == cid or c.name.lower() == name.lower() for c in PromptCategory.query.all())
    if clash:
        raise Unprocessable("A category with this name already exists.")
    row = PromptCategory(id=cid, name=name, emoji=data.emoji.strip()[:16] or "✨",
                         position=PromptCategory.query.count())
    db.session.add(row)
    record(current_user(), "prompt.category", f"Added the prompt category “{name}”", [cid])
    db.session.commit()
    return jsonify(prompt_category(row)), 201


@bp.delete("/admin/prompts/categories/<category_id>")
@permission_required("content.write")
def delete_category(category_id: str):
    row = db.session.get(PromptCategory, category_id)
    if row is None:
        raise NotFound("This category no longer exists.")
    used = Prompt.query.filter_by(category_id=category_id).count()
    if used:
        raise Unprocessable(f"“{row.name}” still has {used} prompt(s). Move them first.")
    record(current_user(), "prompt.category", f"Deleted the prompt category “{row.name}”",
           [category_id])
    db.session.delete(row)
    db.session.commit()
    return jsonify({"ok": True})
