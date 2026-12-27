"""Site settings checks (port of frontend `admin/siteRules.ts`). Each returns the first problem as
a sentence naming the block and field, or None."""

import math
import re

from app.core.clock import parse_iso

MAX_SECTIONS = 30
MAX_SLIDES = 8
MAX_ITEMS = 12
MAX_SOCIAL_LINKS = 10
MAX_CHAT_REPLIES = 8
SOCIAL_PLATFORMS = {"youtube", "instagram", "telegram", "facebook", "x", "linkedin", "whatsapp",
                    "pinterest", "reddit", "github", "website"}
_LINK_PATH = re.compile(r"^/[\w\-/?=&.%#]*$")
_HTTPS = re.compile(r"^https://\S+$")
_EMAIL = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def first(*problems):
    return next((p for p in problems if p is not None), None)


def each(items, check):
    for i, item in enumerate(items or []):
        problem = check(item, i)
        if problem:
            return problem
    return None


def text(value) -> str:
    return (value or "").strip() if isinstance(value, str) else ""


def is_link_target(to: str) -> bool:
    return bool(_LINK_PATH.match(to) or _HTTPS.match(to))


def is_image_url(url: str) -> bool:
    return bool(_HTTPS.match(url) or re.match(r"^blob:\S+$", url) or re.match(r"^/\S+$", url))


def _valid_date(value) -> bool:
    try:
        return parse_iso(value) is not None
    except (TypeError, ValueError):
        return False


def link_problem(link, where: str):
    if not link:
        return None
    if not text(link.get("label")):
        return f"{where}: needs a label."
    if not is_link_target(text(link.get("to"))):
        return f"{where}: use a site path like /courses or a full https:// address."
    return None


def image_problem(image, where: str):
    if not image:
        return None
    if not is_image_url(text(image.get("url"))):
        return f"{where}: choose an image or paste a full https:// address."
    if len(image.get("alt") or "") > 150:
        return f"{where}: keep the image description under 150 characters."
    return None


def schedule_problem(item, where: str):
    starts, ends = item.get("startsAt"), item.get("endsAt")
    if starts and not _valid_date(starts):
        return f"{where}: the start date is not valid."
    if ends and not _valid_date(ends):
        return f"{where}: the end date is not valid."
    if starts and ends and parse_iso(ends) <= parse_iso(starts):
        return f"{where}: the end date must be after the start date."
    return None


def _audience_problem(audience, where):
    return f"{where}: pick at most 6 goals." if len((audience or {}).get("interests", [])) > 6 \
        else None


def section_problem(s: dict, where: str):
    common = first(
        None if text(s.get("heading")) else f"{where}: write a heading.",
        schedule_problem(s, where),
        _audience_problem(s.get("audience"), where),
    )
    if common:
        return common
    kind = s.get("type")
    items = s.get("items") or []
    if kind == "hero":
        return first(
            link_problem(s.get("primaryCta"), f"{where}, main button"),
            link_problem(s.get("secondaryCta"), f"{where}, second button"),
            image_problem(s.get("image"), where),
            f"{where}: show at most 6 numbers." if len(s.get("stats") or []) > 6 else None,
        )
    if kind == "promo_carousel":
        slides = s.get("slides") or []
        if not slides:
            return f"{where}: add at least one slide."
        if len(slides) > MAX_SLIDES:
            return f"{where}: use at most {MAX_SLIDES} slides."
        if not 0 <= (s.get("autoplaySec") or 0) <= 30:
            return f"{where}: slide time is 0 (off) to 30 seconds."

        def slide_problem(slide, i):
            at = f"{where}, slide {i + 1}"
            return first(
                None if text(slide.get("title")) else f"{at}: write a title.",
                link_problem(slide.get("cta"), at), image_problem(slide.get("image"), at),
                schedule_problem(slide, at),
                f"{at}: a countdown needs an end date."
                if slide.get("showCountdown") and not slide.get("endsAt") else None,
            )
        return each(slides, slide_problem)
    if kind in ("featured_courses", "recommended_courses", "upcoming_exams", "job_notifications"):
        limit = s.get("limit") or 0
        return None if 1 <= limit <= MAX_ITEMS else f"{where}: show 1 to {MAX_ITEMS} courses."
    if kind == "goal_picker":
        return None
    if kind == "highlights":
        if len(items) > MAX_ITEMS:
            return f"{where}: use at most {MAX_ITEMS} items."
        return each(items, lambda item, i: None if text(item.get("title"))
                    else f"{where}, item {i + 1}: write a title.")
    if kind == "testimonials":
        if len(items) > MAX_ITEMS * 2:
            return f"{where}: use at most {MAX_ITEMS * 2} stories."

        def story_problem(t, i):
            at = f"{where}, story {i + 1}"
            return first(
                None if text(t.get("name")) else f"{at}: add the learner's name.",
                None if len(text(t.get("quote"))) >= 10 else f"{at}: the quote is too short.",
                None if 1 <= (t.get("rating") or 0) <= 5 else f"{at}: rating is 1 to 5 stars.",
                image_problem(t.get("photo"), at),
            )
        return each(items, story_problem)
    if kind == "stats":
        if not 1 <= len(items) <= 6:
            return f"{where}: show 1 to 6 numbers."

        def stat_problem(item, i):
            value = item.get("value")
            ok = isinstance(value, (int, float)) and math.isfinite(value) and value >= 0 \
                and text(item.get("label"))
            return None if ok else f"{where}, number {i + 1}: enter a number and a label."
        return each(items, stat_problem)
    if kind == "logos":
        if len(items) > MAX_ITEMS * 2:
            return f"{where}: use at most {MAX_ITEMS * 2} logos."
        return each(items, lambda item, i: first(
            None if text(item.get("name")) else f"{where}, logo {i + 1}: add a name.",
            image_problem(item.get("image"), f"{where}, logo {i + 1}")))
    if kind == "image_banner":
        return first(image_problem(s.get("image"), where), link_problem(s.get("cta"), where))
    if kind == "faq":
        return each(items, lambda item, i: None if text(item.get("question")) and
                    text(item.get("answer"))
                    else f"{where}, question {i + 1}: write the question and the answer.")
    if kind == "cta":
        return link_problem(s.get("cta"), where)
    return f"{where}: unknown block type."


def homepage_problem(sections: list) -> str | None:
    if not any(s.get("visible") for s in sections):
        return "Show at least one section on the homepage."
    if len(sections) > MAX_SECTIONS:
        return f"Use at most {MAX_SECTIONS} sections."
    return each(sections, lambda s, i: section_problem(s, f"Block {i + 1}"))


def footer_problem(footer: dict) -> str | None:
    email = footer.get("contactEmail")
    phone = footer.get("phone")
    whatsapp = footer.get("whatsapp")
    columns = footer.get("columns") or []
    social = footer.get("social") or []
    return first(
        "Enter a valid contact email." if email and not _EMAIL.match(email) else None,
        "Enter a valid phone number." if phone and not re.match(r"^[+\d][\d\s-]{7,16}$", phone)
        else None,
        "Enter the WhatsApp number with country code, e.g. +91 98765 43210."
        if whatsapp and not _whatsapp_number_ok(whatsapp) else None,
        "Use at most 4 link columns." if len(columns) > 4 else None,
        each(columns, lambda column, c: first(
            None if text(column.get("title")) else f"Column {c + 1}: write a title.",
            each(column.get("links") or [],
                 lambda link, k: link_problem(link, f"Column {c + 1}, link {k + 1}")))),
        f"Use at most {MAX_SOCIAL_LINKS} social profiles." if len(social) > MAX_SOCIAL_LINKS else None,
        each(social, lambda link, i: first(
            None if link.get("platform") in SOCIAL_PLATFORMS
            else f"Social link {i + 1}: choose a platform.",
            None if _HTTPS.match(link.get("url") or "")
            else f"Social link {i + 1}: use a full https:// address.")),
    )


def _whatsapp_number_ok(number: str) -> bool:
    return bool(re.match(r"^\+?\d{10,13}$", re.sub(r"\s", "", number)))


def chat_problem(chat: dict, footer_number: str) -> str | None:
    """The WhatsApp chat button. Without its own number it uses the one in the footer."""
    if not chat.get("enabled"):
        return None
    number = text(chat.get("number"))
    replies = chat.get("replies") or []
    return first(
        "Enter a WhatsApp number here or in Footer & contact."
        if not number and not text(footer_number) else None,
        "Enter the WhatsApp number with country code, e.g. +91 98765 43210."
        if number and not _whatsapp_number_ok(number) else None,
        None if text(chat.get("title")) else "Write a title for the chat window.",
        f"Use at most {MAX_CHAT_REPLIES} quick questions."
        if len(replies) > MAX_CHAT_REPLIES else None,
        each(replies, lambda item, i: None if text(item.get("question")) and text(item.get("answer"))
             else f"Quick question {i + 1}: write the question and the answer."),
    )


def seo_problem(seo: dict) -> str | None:
    title = seo.get("title") or ""
    return first(
        None if len(title.strip()) >= 10 and len(title) <= 70
        else "The page title should be 10 to 70 characters.",
        None if len(seo.get("description") or "") <= 160
        else "Keep the description under 160 characters (search results cut it).",
        image_problem(seo.get("shareImage"), "Share image"),
    )


def popup_problem(popup: dict) -> str | None:
    if not popup.get("enabled"):
        return None
    code = popup.get("couponCode")
    delay = popup.get("delaySec") or 0
    return first(
        None if text(popup.get("heading")) else "Write a heading for the pop-up.",
        None if not code or re.match(r"^[A-Z0-9]{3,20}$", code)
        else "Coupon codes use 3–20 capital letters or digits.",
        None if 0 <= delay <= 120 else "Show the pop-up after 0 to 120 seconds.",
        link_problem(popup.get("cta"), "Pop-up"),
        image_problem(popup.get("image"), "Pop-up"),
    )


def legal_page_problem(page: dict) -> str | None:
    sections = page.get("sections") or []
    return first(
        None if len(text(page.get("title"))) >= 3 else "Write the page title.",
        None if sections else "Add at least one section.",
        each(sections, lambda s, i: None if text(s.get("heading")) and text(s.get("body"))
             else f"Section {i + 1}: write a heading and text."),
    )
