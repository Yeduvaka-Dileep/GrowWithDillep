"""Site settings (brand, theme, menus, homepage blocks…) and legal pages."""

from datetime import datetime

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.clock import utcnow
from app.extensions import db

from .types import Json, UtcDateTime

SITE_KEYS = ("brand", "theme", "announcement", "menu", "footer", "seo", "popup", "homepage", "chat")


class SiteSetting(db.Model):
    """One part of the site config per row (`brand`, `homepage`, …)."""

    __tablename__ = "site_settings"

    key: Mapped[str] = mapped_column(String(30), primary_key=True)
    value: Mapped[dict | list] = mapped_column(Json)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    updated_by: Mapped[str] = mapped_column(String(120), default="")


class LegalPage(db.Model):
    __tablename__ = "legal_pages"

    slug: Mapped[str] = mapped_column(String(40), primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    sections: Mapped[list] = mapped_column(Json, default=list)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
