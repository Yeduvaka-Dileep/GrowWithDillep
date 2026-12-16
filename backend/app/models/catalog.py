"""Catalogue: categories, sections, courses (modules → lessons), products and prices."""

from datetime import datetime

from sqlalchemy import Boolean, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.clock import utcnow
from app.extensions import db

from .types import Json, UtcDateTime


class Category(db.Model):
    __tablename__ = "categories"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    slug: Mapped[str] = mapped_column(String(80), unique=True)
    position: Mapped[int] = mapped_column(Integer, default=0)


class Section(db.Model):
    """Top-level node of the resource tree; every course sits in one."""

    __tablename__ = "sections"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    slug: Mapped[str] = mapped_column(String(120), unique=True)
    path: Mapped[str] = mapped_column(String(255), unique=True)
    visibility: Mapped[str] = mapped_column(String(10), default="paid")


class Course(db.Model):
    """`visibility` public = free resource, paid = sold with plans. `status` archived = disabled."""

    __tablename__ = "courses"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(200))
    subtitle: Mapped[str] = mapped_column(Text, default="")
    description: Mapped[list] = mapped_column(Json, default=list)
    # Empty only for free resources (paid courses need one).
    category_id: Mapped[str | None] = mapped_column(ForeignKey("categories.id"), index=True)
    section_id: Mapped[str] = mapped_column(ForeignKey("sections.id"))
    path: Mapped[str] = mapped_column(String(255), unique=True)
    visibility: Mapped[str] = mapped_column(String(10), default="paid", index=True)
    status: Mapped[str] = mapped_column(String(10), default="draft", index=True)
    level: Mapped[str] = mapped_column(String(20), default="beginner")
    language: Mapped[str] = mapped_column(String(60), default="English")
    image_url: Mapped[str | None] = mapped_column(Text)
    instructor: Mapped[dict] = mapped_column(Json, default=dict)
    outcomes: Mapped[list] = mapped_column(Json, default=list)
    rating: Mapped[float] = mapped_column(Float, default=0)
    rating_count: Mapped[int] = mapped_column(Integer, default=0)
    learners_count: Mapped[int] = mapped_column(Integer, default=0)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    published_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)

    modules: Mapped[list["CourseModule"]] = relationship(
        back_populates="course", order_by="CourseModule.position",
        cascade="all, delete-orphan", lazy="selectin")


class CourseModule(db.Model):
    __tablename__ = "course_modules"

    id: Mapped[str] = mapped_column(String(60), primary_key=True)
    course_id: Mapped[str] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    position: Mapped[int] = mapped_column(Integer, default=0)

    course: Mapped[Course] = relationship(back_populates="modules")
    lessons: Mapped[list["Lesson"]] = relationship(
        back_populates="module", order_by="Lesson.position",
        cascade="all, delete-orphan", lazy="selectin")


class Lesson(db.Model):
    """Kind follows the uploaded file; `article` lessons hold text instead of a file."""

    __tablename__ = "lessons"

    id: Mapped[str] = mapped_column(String(60), primary_key=True)
    module_id: Mapped[str] = mapped_column(
        ForeignKey("course_modules.id", ondelete="CASCADE"), index=True)
    course_id: Mapped[str] = mapped_column(String(40), index=True)
    title: Mapped[str] = mapped_column(String(200))
    kind: Mapped[str] = mapped_column(String(20))
    duration_min: Mapped[int | None] = mapped_column(Integer)
    pages: Mapped[int | None] = mapped_column(Integer)
    is_preview: Mapped[bool] = mapped_column(Boolean, default=False)
    media_id: Mapped[str | None] = mapped_column(String(60))
    file: Mapped[dict | None] = mapped_column(Json)
    text: Mapped[str | None] = mapped_column(Text)
    position: Mapped[int] = mapped_column(Integer, default=0)

    module: Mapped[CourseModule] = relationship(back_populates="lessons")


class Product(db.Model):
    """Sells one paid course (`prd_<course>`); its prices are the plans."""

    __tablename__ = "products"

    id: Mapped[str] = mapped_column(String(60), primary_key=True)
    kind: Mapped[str] = mapped_column(String(20), default="course")
    name: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, default="")
    resource_ids: Mapped[list] = mapped_column(Json, default=list)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    prices: Mapped[list["Price"]] = relationship(
        back_populates="product", order_by="Price.position",
        cascade="all, delete-orphan", lazy="selectin")


class Price(db.Model):
    """Money in paise (integers). Validity is N days or a fixed end date."""

    __tablename__ = "prices"

    id: Mapped[str] = mapped_column(String(60), primary_key=True)
    product_id: Mapped[str] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), index=True)
    label: Mapped[str] = mapped_column(String(80))
    amount_paise: Mapped[int] = mapped_column(Integer)
    compare_at_paise: Mapped[int | None] = mapped_column(Integer)
    validity_days: Mapped[int | None] = mapped_column(Integer)
    fixed_ends_at: Mapped[datetime | None] = mapped_column(UtcDateTime)
    is_recommended: Mapped[bool] = mapped_column(Boolean, default=False)
    position: Mapped[int] = mapped_column(Integer, default=0)

    product: Mapped[Product] = relationship(back_populates="prices")


class MediaAsset(db.Model):
    """An uploaded file. The bytes stay in storage; paid files are never handed out as files."""

    __tablename__ = "media_assets"

    id: Mapped[str] = mapped_column(String(60), primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    kind: Mapped[str] = mapped_column(String(20))
    mime_type: Mapped[str] = mapped_column(String(120))
    size_bytes: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20), default="ready")
    progress: Mapped[int] = mapped_column(Integer, default=100)
    storage_key: Mapped[str | None] = mapped_column(String(255))
    is_public: Mapped[bool] = mapped_column(Boolean, default=False)
    uploaded_by: Mapped[str] = mapped_column(String(120), default="")
    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
