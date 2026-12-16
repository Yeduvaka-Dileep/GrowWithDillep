"""Free resources have no mandatory fields: the admin may save with any one field filled.

`complete()` turns such a partly filled form into a normal course draft: empty modules and lessons
are dropped, and names, the web address and ids that were left out are filled in. Only a form in
which *everything* is empty is refused. Paid courses keep their own, stricter rules (`schemas.py`).
"""

import re
import unicodedata

from app.core.errors import Unprocessable
from app.core.ids import new_id
from app.core.youtube import youtube_id
from app.models import Course

from .schemas import CourseDraftIn, FreeLessonIn, FreeModuleIn, FreeResourceIn

EMPTY = "All fields are empty. Fill in at least one field."
UNTITLED = "Untitled free resource"
SLUG_LENGTH = 100


def slugify(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", plain).strip("-")[:SLUG_LENGTH].strip("-")


def free_slug(wanted: str, course_id: str | None) -> str:
    """`wanted`, or `wanted-2`, `wanted-3`… when another course already uses the address."""
    base = wanted or new_id("resource", 6).replace("_", "-")
    slug, number = base, 1
    while Course.query.filter(Course.slug == slug, Course.id != (course_id or "")).first():
        number += 1
        suffix = f"-{number}"
        slug = base[: SLUG_LENGTH - len(suffix)].strip("-") + suffix
    return slug


def _lesson_has_content(lesson: FreeLessonIn) -> bool:
    return bool(lesson.title or (lesson.text or "").strip() or (lesson.youtube_url or "").strip()
                or (lesson.file and lesson.file.media_id) or lesson.duration_min or lesson.pages)


def _file_title(lesson: FreeLessonIn) -> str:
    """"SSC syllabus 2027.pdf" → "SSC syllabus 2027"."""
    name = lesson.file.name if lesson.file and lesson.file.media_id else ""
    return re.sub(r"\.[A-Za-z0-9]{1,5}$", "", name).strip()[:120]


def _is_empty(draft: FreeResourceIn, modules: list[FreeModuleIn]) -> bool:
    teacher = draft.instructor
    return not any([
        draft.title, draft.slug, draft.subtitle, any(p.strip() for p in draft.description),
        draft.category_id, draft.image_url, any(o.strip() for o in draft.outcomes),
        teacher.name, teacher.title, teacher.bio, modules,
        draft.level != "beginner", draft.language not in ("", "English"),
    ])


def complete(draft: FreeResourceIn, existing: Course | None) -> CourseDraftIn:
    modules = []
    for module in draft.modules:
        lessons = [item for item in module.lessons if _lesson_has_content(item)]
        if module.title or lessons:
            modules.append(module.model_copy(update={"lessons": lessons}))
    if _is_empty(draft, modules):
        raise Unprocessable(EMPTY)

    named = [item.title or _file_title(item) for m in modules for item in m.lessons]
    title = (draft.title or next((n for n in named if n), "")
             or next((m.title for m in modules if m.title), "")
             or draft.subtitle[:120] or UNTITLED)
    for m_index, module in enumerate(modules):
        module.title = module.title or f"Module {m_index + 1}"
        for l_index, item in enumerate(module.lessons):
            video = "Video" if youtube_id(item.youtube_url) else "Lesson"
            item.title = item.title or _file_title(item) or f"{video} {l_index + 1}"

    # A cleared address keeps the one learners may have bookmarked.
    wanted = slugify(draft.slug) or (existing.slug if existing else "") or slugify(title)
    values = draft.model_dump(exclude={"modules", "title", "slug", "plans"})
    return CourseDraftIn.model_construct(
        **{k: v for k, v in values.items() if k != "instructor"},
        instructor=draft.instructor, modules=modules, title=title, plans=[],
        slug=free_slug(wanted, existing.id if existing else None),
    )
