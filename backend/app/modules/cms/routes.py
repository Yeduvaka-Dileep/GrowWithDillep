"""`/api/v1/site/*` (public) and `/api/v1/admin/site/*` (permission `site.write`). See docs/api/cms.md."""

from flask import Blueprint, jsonify, request

from app.core.audit import record
from app.core.auth import current_user, permission_required
from app.core.clock import utcnow
from app.core.errors import NotFound, Unprocessable
from app.core.ids import new_id
from app.extensions import db
from app.models import LegalPage
from app.serializers import legal_page

from .rules import (
    chat_problem, footer_problem, homepage_problem, image_problem, legal_page_problem, link_problem,
    popup_problem, seo_problem,
)
from .service import get_part, legal_pages, set_part, site_config

bp = Blueprint("cms", __name__, url_prefix="/api/v1")


def check(problem: str | None) -> None:
    if problem:
        raise Unprocessable(problem)


def payload() -> dict:
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise Unprocessable("The request body must be a JSON object.")
    return data


@bp.get("/site/config")
def get_config():
    response = jsonify(site_config())
    response.headers["Cache-Control"] = "public, max-age=60"
    return response


@bp.get("/site/pages")
def get_pages():
    return jsonify(legal_pages())


@bp.get("/site/pages/<slug>")
def get_page(slug: str):
    page = db.session.get(LegalPage, slug)
    if page is None:
        raise NotFound("This page does not exist.")
    return jsonify(legal_page(page))


# --- admin ----------------------------------------------------------------------------------

@bp.put("/admin/site/brand")
@permission_required("site.write")
def save_brand():
    data = payload()
    brand, theme = data.get("brand") or {}, data.get("theme") or {}
    name = (brand.get("name") or "").strip()
    if len(name) < 2:
        raise Unprocessable("The site name is too short.")
    check(image_problem(brand.get("logo"), "Logo"))
    check(image_problem(brand.get("favicon"), "Browser icon"))
    actor = current_user()
    set_part("brand", {**brand, "name": name, "tagline": (brand.get("tagline") or "").strip()},
             actor.name)
    set_part("theme", theme, actor.name)
    record(actor, "site.updated", f"Changed the site name and theme ({name})")
    db.session.commit()
    return jsonify(site_config())


@bp.put("/admin/site/announcement")
@permission_required("site.write")
def save_announcement():
    announcement = payload().get("announcement") or {}
    message = (announcement.get("message") or "").strip()
    if announcement.get("enabled") and len(message) < 5:
        raise Unprocessable("Write the announcement (at least 5 characters).")
    if announcement.get("link"):
        check(link_problem(announcement["link"], "Announcement"))
    previous = get_part("announcement") or {}
    changed = message != (previous.get("message") or "")
    actor = current_user()
    set_part("announcement", {**announcement, "message": message,
                              "id": new_id("ann", 8) if changed else previous.get("id")}, actor.name)
    record(actor, "site.updated", f"Updated the announcement: “{message}”"
           if announcement.get("enabled") else "Turned the announcement off")
    db.session.commit()
    return jsonify(site_config())


@bp.put("/admin/site/menu")
@permission_required("site.write")
def save_menu():
    menu = payload().get("menu") or []
    if not menu:
        raise Unprocessable("Keep at least one menu link.")
    if len(menu) > 8:
        raise Unprocessable("At most 8 menu links fit in the header.")
    for i, link in enumerate(menu):
        check(link_problem(link, f"Menu link {i + 1}"))
    clean = [{**link, "label": link["label"].strip(), "to": link["to"].strip()} for link in menu]
    actor = current_user()
    set_part("menu", clean, actor.name)
    record(actor, "site.updated",
           f"Updated the top menu ({', '.join(link['label'] for link in clean)})")
    db.session.commit()
    return jsonify(site_config())


@bp.put("/admin/site/homepage")
@permission_required("site.write")
def save_homepage():
    sections = payload().get("sections") or []
    check(homepage_problem(sections))
    actor = current_user()
    set_part("homepage", sections, actor.name)
    shown = sum(1 for s in sections if s.get("visible"))
    record(actor, "site.updated",
           f"Updated the homepage ({shown} of {len(sections)} sections shown)")
    db.session.commit()
    return jsonify(site_config())


@bp.put("/admin/site/footer")
@permission_required("site.write")
def save_footer():
    footer = payload().get("footer") or {}
    check(footer_problem(footer))
    actor = current_user()
    set_part("footer", footer, actor.name)
    record(actor, "site.updated", "Updated the footer and contact details")
    db.session.commit()
    return jsonify(site_config())


@bp.put("/admin/site/chat")
@permission_required("site.write")
def save_chat():
    chat = payload().get("chat") or {}
    check(chat_problem(chat, (get_part("footer") or {}).get("whatsapp") or ""))
    clean = {
        "enabled": bool(chat.get("enabled")),
        **{key: (chat.get(key) or "").strip()[:limit] for key, limit in
           (("number", 20), ("title", 40), ("greeting", 300), ("message", 300))},
        "replies": [{"id": r.get("id") or new_id("chat", 8), "question": r["question"].strip()[:80],
                     "answer": r["answer"].strip()[:500]} for r in chat.get("replies") or []
                    if r.get("question") and r.get("answer")],
    }
    actor = current_user()
    set_part("chat", clean, actor.name)
    record(actor, "site.updated", "Updated the WhatsApp chat" if clean["enabled"]
           else "Turned the WhatsApp chat off")
    db.session.commit()
    return jsonify(site_config())


@bp.put("/admin/site/seo")
@permission_required("site.write")
def save_seo():
    seo = payload().get("seo") or {}
    check(seo_problem(seo))
    actor = current_user()
    title = seo["title"].strip()
    set_part("seo", {**seo, "title": title,
                     "description": (seo.get("description") or "").strip()}, actor.name)
    record(actor, "site.updated", f"Updated search and sharing ({title})")
    db.session.commit()
    return jsonify(site_config())


@bp.put("/admin/site/popup")
@permission_required("site.write")
def save_popup():
    popup = payload().get("popup") or {}
    check(popup_problem(popup))
    previous = get_part("popup") or {}
    is_new = (popup.get("heading") != previous.get("heading")
              or popup.get("couponCode") != previous.get("couponCode"))
    actor = current_user()
    set_part("popup", {**popup, "id": new_id("popup", 8) if is_new else previous.get("id")},
             actor.name)
    record(actor, "site.updated", f"Updated the pop-up offer: “{(popup.get('heading') or '').strip()}”"
           if popup.get("enabled") else "Turned the pop-up offer off")
    db.session.commit()
    return jsonify(site_config())


@bp.put("/admin/site/pages/<slug>")
@permission_required("site.write")
def save_page(slug: str):
    page = payload().get("page") or {}
    check(legal_page_problem(page))
    row = db.session.get(LegalPage, slug)
    if row is None:
        row = LegalPage(slug=slug)
        db.session.add(row)
    row.title = page["title"].strip()
    row.sections = [{"heading": s["heading"].strip(), "body": s["body"].strip()}
                    for s in page["sections"]]
    row.updated_at = utcnow()
    actor = current_user()
    record(actor, "site.updated", f"Updated the page “{row.title}”")
    db.session.commit()
    return jsonify(legal_page(row))
