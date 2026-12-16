"""Free resources (no mandatory field) and YouTube lessons."""

import pytest
from tests.test_admin import course_draft

from app.core.youtube import youtube_id

VIDEO = "dQw4w9WgXcQ"
URL = "/api/v1/admin/courses"


def blank(**overrides):
    """What the editor sends when nothing was typed."""
    return {
        "slug": "", "title": "", "subtitle": "", "description": [], "categoryId": "",
        "visibility": "public", "status": "draft", "level": "beginner", "language": "English",
        "imageUrl": None, "instructor": {"name": "", "title": "", "bio": ""}, "outcomes": [],
        "modules": [{"id": "mod_1", "title": "", "lessons": [
            {"id": "les_1", "title": "", "kind": "video", "isPreview": False, "file": None}]}],
        "isFeatured": False, "plans": [], **overrides,
    }


def test_everything_empty_is_refused_on_create_and_update(coadmin):
    message = "All fields are empty. Fill in at least one field."
    for body in (blank(), blank(status="published"), {"visibility": "public"}):
        refused = coadmin.post(URL, json=body)
        assert refused.status_code == 422 and refused.get_json()["error"]["message"] == message
    made = coadmin.post(URL, json=blank(title="Notes")).get_json()["course"]
    assert coadmin.put(f"{URL}/{made['id']}", json=blank()).get_json()["error"]["message"] == message


@pytest.mark.parametrize("field", [
    {"title": "A"}, {"subtitle": "Short"}, {"description": ["One line"]}, {"slug": "my-notes"},
    {"categoryId": "cat_govt"}, {"outcomes": ["One"]}, {"language": "Hindi"},
    {"level": "advanced"}, {"imageUrl": "https://example.com/a.png"},
    {"instructor": {"name": "Ravi", "title": "", "bio": ""}},
])
def test_any_single_field_is_enough(coadmin, visitor, field):
    made = coadmin.post(URL, json=blank(status="published", **field))
    assert made.status_code == 201, made.get_json()
    course = made.get_json()["course"]
    assert course["title"] and course["slug"] and course["modules"] == []
    page = visitor.get(f"/api/v1/catalog/courses/{course['slug']}")
    assert page.status_code == 200
    assert any(c["id"] == course["id"] for c in visitor.get("/api/v1/bootstrap").get_json()
               ["catalog"]["courses"])


def test_names_and_addresses_are_filled_in(coadmin):
    lessons = [{"id": "l1", "title": "", "kind": "video", "isPreview": False,
                "youtubeUrl": f"https://youtu.be/{VIDEO}"},
               {"id": "l2", "title": "", "kind": "article", "isPreview": False, "text": ""}]
    body = blank(modules=[{"id": "m", "title": "", "lessons": lessons}])
    first = coadmin.post(URL, json=body).get_json()["course"]
    assert first["title"] == "Untitled free resource" and first["slug"] == "untitled-free-resource"
    assert [m["title"] for m in first["modules"]] == ["Module 1"]
    assert [item["title"] for item in first["modules"][0]["lessons"]] == ["Video 1"]
    second = coadmin.post(URL, json=body).get_json()["course"]
    assert second["slug"] == "untitled-free-resource-2"
    typed = coadmin.post(URL, json=blank(slug="My  SSC Notes!")).get_json()["course"]
    assert typed["slug"] == "my-ssc-notes"
    # Clearing the address later keeps the old one, so shared links go on working.
    kept = coadmin.put(f"{URL}/{typed['id']}", json=blank(title="New name")).get_json()["course"]
    assert (kept["slug"], kept["title"], kept["categoryId"]) == ("my-ssc-notes", "New name", "")


def test_paid_courses_keep_their_rules(coadmin):
    assert coadmin.post(URL, json=course_draft(title="")).status_code == 422
    no_category = coadmin.post(URL, json=course_draft(categoryId=""))
    assert no_category.get_json()["error"]["message"] == "Choose a category."


@pytest.mark.parametrize("link", [
    f"https://www.youtube.com/watch?v={VIDEO}&t=42s", f"https://youtu.be/{VIDEO}?si=abc",
    f"youtube.com/shorts/{VIDEO}", f"https://m.youtube.com/live/{VIDEO}",
    f"https://www.youtube.com/embed/{VIDEO}", f" http://youtube.com/watch?list=PL1&v={VIDEO} ",
])
def test_youtube_links_people_paste(link):
    assert youtube_id(link) == VIDEO


@pytest.mark.parametrize("link", [
    "", None, "https://vimeo.com/123", "https://youtube.com/@channel", "javascript:alert(1)",
    f"https://youtube.com.evil.example/watch?v={VIDEO}", "https://youtu.be/short",
    "https://www.youtube.com/playlist?list=PL123", f"https://evil.example/youtu.be/{VIDEO}",
])
def test_links_that_are_not_one_youtube_video(link):
    assert youtube_id(link) is None


def test_paid_youtube_lesson_is_shown_only_after_the_access_check(coadmin, visitor, member, app):
    lesson = {"id": "yt", "title": "Intro", "kind": "video", "isPreview": False,
              "youtubeUrl": f"https://youtu.be/{VIDEO}"}
    plan = {"label": "90 days", "amountPaise": 49900, "validityDays": 90, "isRecommended": True}
    made = coadmin.post(URL, json=course_draft(
        slug="yt-course", status="published", plans=[plan],
        modules=[{"id": "m", "title": "Module", "lessons": [lesson]}])).get_json()["course"]
    saved = made["modules"][0]["lessons"][0]
    assert saved["youtubeUrl"] == f"https://www.youtube.com/watch?v={VIDEO}"
    for caller in (visitor, member):
        for path in ("/bootstrap", "/catalog", "/catalog/courses/yt-course"):
            assert VIDEO not in caller.get(f"/api/v1{path}").get_data(as_text=True)
        refused = caller.get(f"/api/v1/learn/yt-course/lessons/{saved['id']}")
        assert refused.status_code == 403 and VIDEO not in refused.get_data(as_text=True)
    opened = coadmin.get(f"/api/v1/learn/yt-course/lessons/{saved['id']}").get_json()
    assert opened["youtubeId"] == VIDEO and opened["fileUrl"] is None
    # Editing without touching the link keeps the video.
    again = coadmin.put(f"{URL}/{made['id']}", json=course_draft(
        slug="yt-course", modules=made["modules"])).get_json()["course"]
    assert again["modules"][0]["lessons"][0]["youtubeUrl"] == saved["youtubeUrl"]


def test_free_youtube_lesson_plays_but_has_no_download(coadmin, student):
    lesson = {"id": "yt", "title": "", "kind": "video", "isPreview": False,
              "youtubeUrl": f"https://youtu.be/{VIDEO}"}
    made = coadmin.post(URL, json=blank(status="published", modules=[
        {"id": "m", "title": "", "lessons": [lesson]}])).get_json()["course"]
    lesson_id = made["modules"][0]["lessons"][0]["id"]
    opened = student.get(f"/api/v1/learn/{made['slug']}/lessons/{lesson_id}").get_json()
    assert opened["youtubeId"] == VIDEO
    assert opened["canDownload"] is False and opened["isProtected"] is False


def test_a_wrong_video_link_is_explained(coadmin):
    lesson = {"id": "yt", "title": "Clip", "kind": "video", "youtubeUrl": "https://vimeo.com/1"}
    refused = coadmin.post(URL, json=blank(modules=[{"id": "m", "title": "", "lessons": [lesson]}]))
    assert refused.status_code == 422
    assert refused.get_json()["error"]["message"].startswith("Paste a link to one YouTube video")
