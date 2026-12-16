"""`/api/v1/careers/exams` (public), `/api/v1/me/exam-reminders` and the admin exam calendar
(`site.write`). See docs/api/careers.md."""

import re

from flask import Blueprint, jsonify
from pydantic import Field

from app.core.audit import record
from app.core.auth import current_user, permission_required
from app.core.clock import parse_iso
from app.core.errors import NotFound, Unprocessable
from app.core.http import CamelModel, body
from app.core.ids import new_id
from app.extensions import db
from app.models import Exam, ExamReminder
from app.serializers import exam

bp = Blueprint("careers", __name__, url_prefix="/api/v1")


@bp.get("/careers/exams")
def exams():
    rows = Exam.query.order_by(Exam.apply_ends_at).all()
    response = jsonify([exam(e) for e in rows])
    response.headers["Cache-Control"] = "public, max-age=60"
    return response


@bp.get("/me/exam-reminders")
def my_reminders():
    user = current_user()
    return jsonify([r.exam_id for r in ExamReminder.query.filter_by(user_id=user.id)])


@bp.post("/me/exam-reminders/<exam_id>")
def toggle_reminder(exam_id: str):
    """Follow or stop following an exam ("Remind me")."""
    user = current_user()
    if db.session.get(Exam, exam_id) is None:
        raise NotFound("This exam is no longer on the calendar.")
    row = db.session.get(ExamReminder, (user.id, exam_id))
    if row:
        db.session.delete(row)
    else:
        db.session.add(ExamReminder(user_id=user.id, exam_id=exam_id))
    db.session.commit()
    return my_reminders()


class ExamIn(CamelModel):
    id: str | None = None
    name: str = Field(max_length=160)
    conducting_body: str = Field(max_length=160)
    category_id: str
    apply_starts_at: str | None = None
    apply_ends_at: str | None = None
    exam_date: str | None = None
    official_url: str = ""
    course_id: str | None = None
    notes: str = Field(default="", max_length=1000)


def _valid(value: str | None):
    try:
        return parse_iso(value)
    except ValueError:
        return None


def exam_problem(data: ExamIn) -> str | None:
    """Port of frontend `examProblem`."""
    starts, ends, day = _valid(data.apply_starts_at), _valid(data.apply_ends_at), _valid(data.exam_date)
    if len(data.name.strip()) < 3:
        return "Write the exam name."
    if not data.conducting_body.strip():
        return "Write who conducts the exam."
    if not starts or not ends:
        return "Enter the application dates."
    if ends <= starts:
        return "Applications must close after they open."
    if data.exam_date is not None and (day is None or day < ends):
        return ("The exam date must be after applications close (or leave it empty for “to be "
                "announced”).")
    if not re.fullmatch(r"https://\S+", data.official_url):
        return "Link the official site with a full https:// address."
    return None


@bp.get("/admin/careers/reminders")
@permission_required("site.write")
def reminder_counts():
    counts: dict[str, int] = {}
    for row in ExamReminder.query.all():
        counts[row.exam_id] = counts.get(row.exam_id, 0) + 1
    return jsonify(counts)


@bp.put("/admin/careers/exams/<exam_id>")
@permission_required("site.write")
def save_exam(exam_id: str):
    data = body(ExamIn)
    if problem := exam_problem(data):
        raise Unprocessable(problem)
    row = db.session.get(Exam, exam_id)
    if row is None:
        row = Exam(id=exam_id if exam_id.startswith("exm_") else new_id("exm"))
        db.session.add(row)
    row.name = data.name.strip()
    row.conducting_body = data.conducting_body.strip()
    row.category_id = data.category_id
    row.apply_starts_at = parse_iso(data.apply_starts_at)
    row.apply_ends_at = parse_iso(data.apply_ends_at)
    row.exam_date = parse_iso(data.exam_date)
    row.official_url = data.official_url
    row.course_id = data.course_id or None
    row.notes = data.notes.strip()
    record(current_user(), "careers.updated", f"Saved the exam {row.name}", [row.id])
    db.session.commit()
    return jsonify(exam(row))


@bp.delete("/admin/careers/exams/<exam_id>")
@permission_required("site.write")
def delete_exam(exam_id: str):
    row = db.session.get(Exam, exam_id)
    if row is None:
        raise NotFound("This exam no longer exists.")
    record(current_user(), "careers.updated", f"Deleted the exam {row.name}", [row.id])
    ExamReminder.query.filter_by(exam_id=exam_id).delete()
    db.session.delete(row)
    db.session.commit()
    return jsonify({"ok": True})
