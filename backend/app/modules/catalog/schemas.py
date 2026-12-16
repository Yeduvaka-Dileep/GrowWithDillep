"""What the admin course editor sends (`CourseDraft` + plans).

Paid courses use the strict models; free resources use the `Free…` ones, where nothing is required
(`free_resources.py` fills in what was left out).
"""

from typing import Literal

from pydantic import Field, field_validator

from app.core.http import CamelModel
from app.core.youtube import INVALID, youtube_id

LessonKind = Literal["video", "audio", "pdf", "document", "image", "file", "article"]


class LessonFileIn(CamelModel):
    media_id: str = ""
    name: str = ""
    mime_type: str = ""
    size_bytes: int = 0


class LessonIn(CamelModel):
    id: str = Field(min_length=1, max_length=60)
    title: str = Field(min_length=2, max_length=120)
    kind: LessonKind
    duration_min: int | None = Field(default=None, ge=0, le=100000)
    pages: int | None = Field(default=None, ge=0, le=100000)
    is_preview: bool = False
    file: LessonFileIn | None = None
    text: str | None = Field(default=None, max_length=100000)
    # Video lessons: a YouTube link instead of an uploaded file.
    youtube_url: str | None = Field(default=None, max_length=500)

    @field_validator("youtube_url")
    @classmethod
    def _one_video(cls, value: str | None) -> str | None:
        if value and youtube_id(value) is None:
            raise ValueError(INVALID)
        return value or None


class ModuleIn(CamelModel):
    id: str = Field(min_length=1, max_length=60)
    title: str = Field(min_length=2, max_length=120)
    lessons: list[LessonIn] = Field(default_factory=list, max_length=500)


class InstructorIn(CamelModel):
    name: str = ""
    title: str = ""
    bio: str = ""


class PlanIn(CamelModel):
    id: str | None = None
    label: str = Field(min_length=2, max_length=40)
    amount_paise: int
    compare_at_paise: int | None = None
    validity_days: int | None = Field(default=None, ge=1, le=3650)
    fixed_ends_at: str | None = None
    is_recommended: bool = False


class CourseDraftIn(CamelModel):
    id: str | None = None
    slug: str = Field(min_length=3, max_length=100, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    title: str = Field(min_length=3, max_length=200)
    subtitle: str = Field(default="", max_length=300)
    description: list[str] = Field(default_factory=list)
    category_id: str
    visibility: Literal["public", "paid"]
    status: Literal["draft", "published", "archived"]
    level: Literal["beginner", "intermediate", "advanced"]
    language: str = Field(default="English", max_length=60)
    image_url: str | None = None
    instructor: InstructorIn = Field(default_factory=InstructorIn)
    outcomes: list[str] = Field(default_factory=list)
    modules: list[ModuleIn] = Field(default_factory=list, max_length=100)
    is_featured: bool = False
    plans: list[PlanIn] = Field(default_factory=list, max_length=10)


class FreeLessonIn(LessonIn):
    id: str = Field(default="", max_length=60)
    title: str = Field(default="", max_length=200)


class FreeModuleIn(ModuleIn):
    id: str = Field(default="", max_length=60)
    title: str = Field(default="", max_length=200)
    lessons: list[FreeLessonIn] = Field(default_factory=list, max_length=500)


class FreeResourceIn(CamelModel):
    id: str | None = None
    slug: str = ""
    title: str = Field(default="", max_length=200)
    subtitle: str = ""
    description: list[str] = Field(default_factory=list)
    category_id: str = ""
    visibility: Literal["public"] = "public"
    status: Literal["draft", "published", "archived"] = "draft"
    level: Literal["beginner", "intermediate", "advanced"] = "beginner"
    language: str = Field(default="", max_length=60)
    image_url: str | None = None
    instructor: InstructorIn = Field(default_factory=InstructorIn)
    outcomes: list[str] = Field(default_factory=list)
    modules: list[FreeModuleIn] = Field(default_factory=list, max_length=100)
    is_featured: bool = False


class StatusIn(CamelModel):
    status: Literal["draft", "published", "archived"]
