"""What the admin saves is what everyone gets, and open pages are told about it."""

import pytest
from tests.conftest import STUDENT, login

from app.core.tokens import issue_access_token


def version(api) -> str:
    return api.get("/api/v1/bootstrap/version").get_json()["version"]


def site(api) -> dict:
    return api.get("/api/v1/bootstrap").get_json()["site"]


def test_every_site_setting_reaches_learners_and_visitors(coadmin, student, visitor):
    before = site(coadmin)
    footer = {**before["footer"], "about": "Changed footer", "social": [
        {"platform": p, "url": f"https://example.com/{p}"} for p in
        ("youtube", "instagram", "telegram", "facebook", "x", "linkedin", "whatsapp", "pinterest",
         "reddit", "website")]}
    homepage = [{**s, "heading": f"Changed {i}"} for i, s in enumerate(before["homepage"])]
    changes = {
        "brand": {"brand": {**before["brand"], "name": "Changed name"}, "theme": before["theme"]},
        "announcement": {"announcement": {"enabled": True, "message": "Changed bar", "link": None}},
        "menu": {"menu": [{"label": "Changed", "to": "/courses"}]},
        "footer": {"footer": footer},
        "homepage": {"sections": homepage},
        "seo": {"seo": {"title": "Changed page title", "description": "", "shareImage": None}},
        "popup": {"popup": {**before["popup"], "heading": "Changed offer"}},
        "chat": {"chat": {**before["chat"], "title": "Changed chat"}},
    }
    for part, body in changes.items():
        seen = version(student), version(visitor)
        saved = coadmin.put(f"/api/v1/admin/site/{part}", json=body)
        assert saved.status_code == 200, (part, saved.get_json())
        assert version(student) != seen[0] and version(visitor) != seen[1], part
        for viewer in (student, visitor):
            assert "Changed" in str(site(viewer)[part]), part
            assert site(viewer) == site(coadmin)
    assert len(site(visitor)["footer"]["social"]) == 10


def test_social_profiles_up_to_ten(coadmin):
    footer = site(coadmin)["footer"]
    link = {"platform": "youtube", "url": "https://youtube.com/@a"}
    too_many = coadmin.put("/api/v1/admin/site/footer", json={"footer": {**footer, "social": [link] * 11}})
    assert too_many.get_json()["error"]["message"] == "Use at most 10 social profiles."
    unknown = {"platform": "myspace", "url": "https://example.com"}
    refused = coadmin.put("/api/v1/admin/site/footer", json={"footer": {**footer, "social": [unknown]}})
    assert refused.get_json()["error"]["message"] == "Social link 1: choose a platform."


def test_version_is_stable_until_something_changes(student, visitor, coadmin):
    assert version(student) == version(student)
    assert version(student) == student.get("/api/v1/bootstrap").get_json()["version"]
    seen = version(visitor)
    made = coadmin.post("/api/v1/admin/courses", json={"visibility": "public", "title": "Fresh",
                                                       "status": "published"})
    assert made.status_code == 201 and version(visitor) != seen


def test_a_learners_own_changes_reach_their_other_tabs(app, student, member, coadmin):
    other_device = login(app.test_client(), STUDENT)
    seen = version(other_device), version(member), version(coadmin)
    student.patch("/api/v1/me", json={"profile": {"interests": ["cat_bank"]}})
    assert version(other_device) != seen[0]
    assert version(member) == seen[1]


def test_new_learners_show_up_for_staff(client, coadmin, member):
    seen = version(coadmin), version(member)
    client.post("/api/v1/auth/register", json={
        "name": "Asha Rao", "email": "asha@example.com", "phone": "9876543210",
        "password": "Strong1234"})
    assert version(coadmin) != seen[0] and version(member) == seen[1]


@pytest.mark.parametrize("path", ["/bootstrap", "/bootstrap/version", "/catalog"])
def test_an_expired_token_is_renewed_not_treated_as_a_visitor(student, path):
    import jwt

    claims = jwt.decode(student.token, options={"verify_signature": False})
    student.token = issue_access_token(user_id=claims["sub"], session_id=claims["sid"],
                                       token_version=claims["ver"], minutes=-5)
    assert student.get(f"/api/v1{path}").status_code == 401


def test_chat_settings(coadmin, student, visitor):
    from app.extensions import db
    from app.models import SiteSetting

    # A database from before this feature starts with the standard questions.
    db.session.delete(db.session.get(SiteSetting, "chat"))
    db.session.commit()
    chat = site(visitor)["chat"]
    assert chat["enabled"] and chat["replies"]
    save = lambda **patch: coadmin.put("/api/v1/admin/site/chat", json={"chat": {**chat, **patch}})  # noqa: E731
    assert save(number="12").get_json()["error"]["message"].startswith("Enter the WhatsApp number")
    assert save(title=" ").get_json()["error"]["message"] == "Write a title for the chat window."
    question = {"id": "q", "question": "Fees?", "answer": "From ₹199."}
    assert save(replies=[question] * 9).status_code == 422
    assert save(replies=[{**question, "answer": ""}]).get_json()["error"]["message"] \
        == "Quick question 1: write the question and the answer."
    assert save(replies=[question], number="+91 98765 43210").status_code == 200
    assert site(visitor)["chat"]["replies"] == [question]
    assert save(enabled=False, title="").status_code == 200
    assert student.put("/api/v1/admin/site/chat", json={"chat": chat}).status_code == 404
    # No number anywhere: nobody could be reached.
    footer = site(coadmin)["footer"]
    coadmin.put("/api/v1/admin/site/footer", json={"footer": {**footer, "whatsapp": ""}})
    assert save(number="").get_json()["error"]["message"] \
        == "Enter a WhatsApp number here or in Footer & contact."
