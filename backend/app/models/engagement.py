"""Engagement: exam calendar, Prompt studio, reviews and the notification bell."""

from datetime import datetime

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.clock import utcnow
from app.extensions import db

from .types import Json, UtcDateTime


class Exam(db.Model):
    __tablename__ = "exams"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    name: Mapped[str] = mapped_column(String(160))
    conducting_body: Mapped[str] = mapped_column(String(160))
    category_id: Mapped[str] = mapped_column(String(40), index=True)
    apply_starts_at: Mapped[datetime] = mapped_column(UtcDateTime)
    apply_ends_at: Mapped[datetime] = mapped_column(UtcDateTime)
    exam_date: Mapped[datetime | None] = mapped_column(UtcDateTime)
    official_url: Mapped[str] = mapped_column(Text, default="")
    course_id: Mapped[str | None] = mapped_column(String(40))
    notes: Mapped[str] = mapped_column(Text, default="")


class ExamReminder(db.Model):
    """A learner follows an exam ("Remind me")."""

    __tablename__ = "exam_reminders"

    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    exam_id: Mapped[str] = mapped_column(ForeignKey("exams.id", ondelete="CASCADE"), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class PromptCategory(db.Model):
    __tablename__ = "prompt_categories"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    emoji: Mapped[str] = mapped_column(String(16), default="")
    position: Mapped[int] = mapped_column(Integer, default=0)


class Prompt(db.Model):
    __tablename__ = "prompts"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    summary: Mapped[str] = mapped_column(String(240))
    category_id: Mapped[str] = mapped_column(String(40), index=True)
    tools: Mapped[list] = mapped_column(Json, default=list)
    format: Mapped[str] = mapped_column(String(10))
    body: Mapped[str] = mapped_column(Text, default="")
    file_name: Mapped[str | None] = mapped_column(String(255))
    file_media_id: Mapped[str | None] = mapped_column(String(60))
    link_url: Mapped[str | None] = mapped_column(Text)
    tags: Mapped[list] = mapped_column(Json, default=list)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[str] = mapped_column(String(10), default="draft")
    uses: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class Review(db.Model):
    """One review per learner per course; public only after approval."""

    __tablename__ = "reviews"
    __table_args__ = (UniqueConstraint("course_id", "user_id"),)

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    course_id: Mapped[str] = mapped_column(String(40), index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    user_name: Mapped[str] = mapped_column(String(120))
    rating: Mapped[int] = mapped_column(Integer)
    text: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(10), default="pending", index=True)
    reply: Mapped[str | None] = mapped_column(Text)
    moderated_by: Mapped[str | None] = mapped_column(String(120))
    promoted: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)


class Broadcast(db.Model):
    """A message the admin sends to learners' bells (segment: who, goals or named users)."""

    __tablename__ = "broadcasts"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    body: Mapped[str] = mapped_column(Text)
    link: Mapped[str | None] = mapped_column(Text)
    segment: Mapped[dict] = mapped_column(Json, default=dict)
    sent_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow, index=True)
    sent_by: Mapped[str] = mapped_column(String(120))


class NotificationState(db.Model):
    """Per learner: notification ids read and cleared from the bell."""

    __tablename__ = "notification_states"

    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    read: Mapped[list] = mapped_column(Json, default=list)
    cleared: Mapped[list] = mapped_column(Json, default=list)
