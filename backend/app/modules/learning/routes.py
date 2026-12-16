"""Lessons and files: admin uploads, opening a lesson (access checked every time), free downloads
and "save to my account". See docs/api/learning.md.

Paid files are never given out as files: they are streamed inline for the protected viewer through
a short-lived signed link (production: encrypted HLS / page images). Free resources may be
downloaded.
"""

import mimetypes

from flask import Blueprint, jsonify, request, send_file

from app.core import storage
from app.core.access import compute_access, user_entitlements
from app.core.audit import record
from app.core.auth import current_user, optional_user, permission_required
from app.core.errors import NotFound, Unprocessable
from app.core.http import CamelModel, body
from app.core.ids import new_id
from app.extensions import db, limiter
from app.models import Course, Lesson, MediaAsset, SavedDownload
from app.serializers import media

from .rules import classify_file, extension_of

bp = Blueprint("learning", __name__, url_prefix="/api/v1")
LINK_SECONDS = 300
PRINTABLE = {"pdf", "document", "image", "article"}


# --- admin uploads --------------------------------------------------------------------------

@bp.post("/admin/media")
@permission_required("content.write", "site.write")
@limiter.limit("120 per hour")
def upload_media():
    """Any allowed format (multipart field `file`). Images can be public (site pictures)."""
    file = request.files.get("file")
    if file is None or not file.filename:
        raise Unprocessable("Choose a file to upload.")
    asset_id = new_id("med")
    ext = extension_of(file.filename)
    key = f"media/{asset_id}.{ext}" if ext else f"media/{asset_id}"
    size = storage.save(key, file.stream)
    kind, problem = classify_file(file.filename, size)
    if problem:
        storage.delete(key)
        raise Unprocessable(problem)
    actor = current_user()
    asset = MediaAsset(
        id=asset_id, name=file.filename[:255], kind=kind,
        mime_type=file.mimetype or mimetypes.guess_type(file.filename)[0] or "application/octet-stream",
        size_bytes=size, status="ready", progress=100, storage_key=key,
        is_public=kind == "image" and request.form.get("public") == "1",
        uploaded_by=actor.name,
    )
    db.session.add(asset)
    record(actor, "media.uploaded", f"Uploaded {asset.name}", [asset.id])
    db.session.commit()
    return jsonify(media(asset)), 201


@bp.get("/admin/media")
@permission_required("content.view", "site.write")
def list_media():
    rows = MediaAsset.query.order_by(MediaAsset.created_at.desc()).limit(500).all()
    return jsonify([media(m) for m in rows])


@bp.get("/media/<asset_id>/preview")
def media_preview(asset_id: str):
    """Public pictures only (site images, avatars, course covers)."""
    asset = db.session.get(MediaAsset, asset_id)
    path = storage.path_of(asset.storage_key) if asset and asset.is_public else None
    if path is None:
        raise NotFound()
    response = send_file(path, mimetype=asset.mime_type, max_age=86400)
    response.headers["Content-Security-Policy"] = "default-src 'none'"
    return response


# --- opening a lesson -----------------------------------------------------------------------

def _find_lesson(slug: str, lesson_id: str) -> tuple[Course, Lesson]:
    course = Course.query.filter_by(slug=slug).first()
    lesson = db.session.get(Lesson, lesson_id)
    if course is None or lesson is None or lesson.course_id != course.id:
        raise NotFound("This lesson does not exist.")
    return course, lesson


@bp.get("/learn/<slug>/lessons/<lesson_id>")
def open_lesson(slug: str, lesson_id: str):
    """The access decision for one lesson plus, when allowed, a short-lived link to its file."""
    user = optional_user()
    course, lesson = _find_lesson(slug, lesson_id)
    if course.status != "published" and not (user and user.is_staff):
        raise NotFound("This lesson does not exist.")
    access = compute_access(path=course.path, visibility=course.visibility,
                            is_preview=lesson.is_preview, user=user,
                            entitlements=user_entitlements(user))
    if not access["canView"]:
        state = access["state"]
        return jsonify({"canOpen": False, "state": state,
                        "lockedReason": "renew" if state == "expired" else "buy"}), 403
    free = course.visibility == "public"
    asset = db.session.get(MediaAsset, lesson.media_id) if lesson.media_id else None
    video_id = (lesson.file or {}).get("youtubeId")
    result = {
        "canOpen": True, "state": access["state"], "kind": lesson.kind, "isProtected": not free,
        "canDownload": free and user is not None and lesson.kind != "article"
        and not video_id,
        "canPrint": free and user is not None and lesson.kind in PRINTABLE,
        "text": lesson.text if lesson.kind == "article" else None,
        "fileUrl": None, "downloadUrl": None, "watermark": None, "youtubeId": video_id,
    }
    if asset and asset.storage_key:
        token = storage.sign({"m": asset.id, "u": user.id if user else None, "d": False})
        result["fileUrl"] = f"/api/v1/files/{token}"
        if result["canDownload"]:
            result["downloadUrl"] = "/api/v1/files/" + storage.sign(
                {"m": asset.id, "u": user.id, "d": True})
    if not free and user:
        result["watermark"] = {"email": user.email, "phone": user.phone}
    return jsonify(result)


@bp.get("/files/<token>")
def serve_file(token: str):
    data = storage.unsign(token, LINK_SECONDS)
    asset = db.session.get(MediaAsset, data["m"]) if data else None
    path = storage.path_of(asset.storage_key) if asset and asset.storage_key else None
    if path is None:
        raise NotFound("This link has expired. Open the lesson again.")
    response = send_file(path, mimetype=asset.mime_type, as_attachment=bool(data.get("d")),
                         download_name=asset.name, conditional=True, max_age=0)
    response.headers["Cache-Control"] = "private, no-store"
    if asset.mime_type == "application/pdf":
        # The browser's PDF viewer does not run in a sandboxed document; the lesson page frames it.
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'self'"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
    else:
        response.headers["Content-Security-Policy"] = "default-src 'none'; sandbox"
    return response


# --- saved to my account (paid lessons) -----------------------------------------------------

def _download_json(row: SavedDownload) -> dict:
    from app.core.clock import iso
    return {"id": row.id, "userId": row.user_id, "courseId": row.course_id,
            "lessonId": row.lesson_id, "savedAt": iso(row.saved_at)}


@bp.get("/me/downloads")
def my_downloads():
    user = current_user()
    rows = SavedDownload.query.filter_by(user_id=user.id).order_by(SavedDownload.saved_at.desc())
    return jsonify([_download_json(r) for r in rows])


class SaveIn(CamelModel):
    course_id: str
    lesson_id: str


@bp.post("/me/downloads")
def save_download():
    user = current_user()
    data = body(SaveIn)
    course = db.session.get(Course, data.course_id)
    lesson = db.session.get(Lesson, data.lesson_id)
    if course is None or lesson is None or lesson.course_id != course.id:
        raise NotFound("This lesson does not exist.")
    access = compute_access(path=course.path, visibility=course.visibility, is_preview=False,
                            user=user, entitlements=user_entitlements(user))
    if course.visibility != "paid" or access["state"] not in ("owned", "expiring", "admin"):
        raise Unprocessable("You can save lessons of courses you have access to.")
    row = SavedDownload.query.filter_by(user_id=user.id, lesson_id=lesson.id).first()
    if row is None:
        row = SavedDownload(id=new_id("dl"), user_id=user.id, course_id=course.id,
                            lesson_id=lesson.id)
        db.session.add(row)
        db.session.commit()
    return jsonify(_download_json(row)), 201


@bp.delete("/me/downloads/<download_id>")
def remove_download(download_id: str):
    user = current_user()
    row = db.session.get(SavedDownload, download_id)
    if row is None or row.user_id != user.id:
        raise NotFound()
    db.session.delete(row)
    db.session.commit()
    return jsonify({"ok": True})
