"""Reading and writing the site config (one row per part)."""

import json
from functools import lru_cache
from pathlib import Path

from app.core.clock import utcnow
from app.extensions import db
from app.models import SITE_KEYS, LegalPage, SiteSetting
from app.serializers import legal_page


@lru_cache(maxsize=1)
def _starting_values() -> dict:
    file = Path(__file__).resolve().parents[2] / "seed" / "data" / "site_config.json"
    return json.loads(file.read_text(encoding="utf-8"))


def site_config() -> dict:
    rows = {row.key: row.value for row in SiteSetting.query.all()}
    # A part that is newer than this database (e.g. `chat`) starts with the seed's values.
    return {key: rows[key] if key in rows else _starting_values().get(key) for key in SITE_KEYS}


def get_part(key: str):
    row = db.session.get(SiteSetting, key)
    return row.value if row else None


def set_part(key: str, value, actor_name: str) -> None:
    row = db.session.get(SiteSetting, key)
    if row is None:
        row = SiteSetting(key=key)
        db.session.add(row)
    row.value = value
    row.updated_at = utcnow()
    row.updated_by = actor_name


def legal_pages() -> list[dict]:
    return [legal_page(p) for p in LegalPage.query.order_by(LegalPage.slug).all()]
