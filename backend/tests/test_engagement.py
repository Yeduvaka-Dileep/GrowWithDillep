def hero_home():
    return [{"id": "h", "type": "hero", "visible": True, "heading": "Hello there",
             "audience": {"who": "everyone", "interests": []}, "startsAt": None, "endsAt": None,
             "primaryCta": {"label": "Go", "to": "/courses"}, "secondaryCta": None,
             "image": None, "stats": []}]


def test_site_settings_rules_and_save(coadmin, visitor, student):
    bad = coadmin.put("/api/v1/admin/site/homepage", json={"sections": [
        {**hero_home()[0], "primaryCta": {"label": "Go", "to": "javascript:alert(1)"}}]})
    assert bad.get_json()["error"]["message"] == \
        "Block 1, main button: use a site path like /courses or a full https:// address."
    assert coadmin.put("/api/v1/admin/site/homepage",
                       json={"sections": hero_home()}).status_code == 200
    assert visitor.get("/api/v1/site/config").get_json()["homepage"][0]["heading"] == "Hello there"
    assert student.put("/api/v1/admin/site/homepage", json={"sections": hero_home()}).status_code == 404


def test_announcement_gets_new_id_when_text_changes(owner):
    before = owner.get("/api/v1/site/config").get_json()["announcement"]
    after = owner.put("/api/v1/admin/site/announcement", json={"announcement": {
        **before, "message": "A brand new message"}}).get_json()["announcement"]
    assert after["id"] != before["id"]


def test_review_flow(student, coadmin, visitor):
    short = student.put("/api/v1/courses/crs_ssc_cgl/reviews/me", json={"rating": 5, "text": "Good"})
    assert short.status_code == 422
    written = student.put("/api/v1/courses/crs_ssc_cgl/reviews/me",
                          json={"rating": 5, "text": "Clear lessons and great mock tests overall."})
    assert written.get_json()["status"] == "pending"
    assert not any(r["id"] == written.get_json()["id"]
                   for r in visitor.get("/api/v1/reviews").get_json())
    review_id = written.get_json()["id"]
    coadmin.post(f"/api/v1/admin/reviews/{review_id}/moderate", json={"status": "approved"})
    assert any(r["id"] == review_id for r in visitor.get("/api/v1/reviews").get_json())
    assert coadmin.post(f"/api/v1/admin/reviews/{review_id}/promote").status_code == 200
    again = coadmin.post(f"/api/v1/admin/reviews/{review_id}/promote")
    assert again.get_json()["error"]["message"] == "This review is already on the homepage."


def test_non_buyer_cannot_review(member):
    response = member.put("/api/v1/courses/crs_ssc_cgl/reviews/me",
                          json={"rating": 4, "text": "I never bought this but here I am."})
    assert response.status_code == 422


def test_exam_reminders_and_admin(member, coadmin):
    assert member.post("/api/v1/me/exam-reminders/exm_ssc_cgl").get_json() == ["exm_ssc_cgl"]
    assert member.post("/api/v1/me/exam-reminders/exm_ssc_cgl").get_json() == []
    exam = {"name": "Test exam", "conductingBody": "Board", "categoryId": "cat_govt",
            "applyStartsAt": "2027-01-01T00:00:00.000Z", "applyEndsAt": "2026-12-01T00:00:00.000Z",
            "examDate": None, "officialUrl": "https://example.com"}
    bad = coadmin.put("/api/v1/admin/careers/exams/exm_new", json=exam)
    assert bad.get_json()["error"]["message"] == "Applications must close after they open."
    exam["applyEndsAt"] = "2027-02-01T00:00:00.000Z"
    assert coadmin.put("/api/v1/admin/careers/exams/exm_new", json=exam).status_code == 200


def test_prompts(coadmin, member, visitor):
    payload = {"title": "Daily plan", "summary": "Builds a plan for the day.",
               "categoryId": "pc_study", "tools": ["any"], "format": "text",
               "body": "Make me a study plan for {{exam}} today please.", "tags": [" Plan ", "plan"],
               "status": "published"}
    categories = visitor.get("/api/v1/prompts").get_json()["categories"]
    payload["categoryId"] = categories[0]["id"]
    saved = coadmin.put("/api/v1/admin/prompts/prm_test", json=payload).get_json()
    assert saved["tags"] == ["plan"]
    assert visitor.post("/api/v1/prompts/prm_test/use").status_code == 401
    assert member.post("/api/v1/prompts/prm_test/use").get_json()["uses"] == 1
    used = coadmin.delete(f"/api/v1/admin/prompts/categories/{categories[0]['id']}")
    assert used.status_code == 422


def test_broadcast_reaches_only_segment(coadmin, student, member):
    coadmin.post("/api/v1/admin/broadcasts", json={
        "title": "Customers only", "body": "Hi", "segment": {"who": "customers"}})
    student_titles = [b["title"] for b in student.get("/api/v1/me/notifications").get_json()["broadcasts"]]
    member_titles = [b["title"] for b in member.get("/api/v1/me/notifications").get_json()["broadcasts"]]
    assert "Customers only" in student_titles and "Customers only" not in member_titles
    member.post("/api/v1/me/notifications/clear", json={"ids": ["a", "b"]})
    assert member.get("/api/v1/me/notifications").get_json()["cleared"] == ["a", "b"]


def test_cart_offer_reaches_learner_checkout(coadmin, member):
    from tests.test_admin import uid
    member_id = uid("member@demo.in")
    coupon = coadmin.post("/api/v1/admin/carts/offer", json={
        "userId": member_id, "percent": 10, "days": 3, "productIds": ["prd_ssc_cgl"]}).get_json()
    offers = member.get("/api/v1/checkout/offers").get_json()
    assert any(o["code"] == coupon["code"] for o in offers)


def test_lesson_access(student, member, visitor):
    preview = visitor.get("/api/v1/learn/ssc-cgl-complete-2027/lessons/ssc_m1_l1")
    assert preview.status_code == 200 and preview.get_json()["state"] == "preview"
    locked = member.get("/api/v1/learn/ssc-cgl-complete-2027/lessons/ssc_m2_l1")
    assert locked.status_code == 403 and locked.get_json()["lockedReason"] == "buy"
    owned = student.get("/api/v1/learn/ssc-cgl-complete-2027/lessons/ssc_m2_l1").get_json()
    assert owned["canOpen"] and owned["isProtected"] and not owned["canDownload"]
    saved = student.post("/api/v1/me/downloads", json={"courseId": "crs_ssc_cgl",
                                                       "lessonId": "ssc_m2_l1"})
    assert saved.status_code == 201


def test_upload_rules(coadmin):
    import io
    bad = coadmin.post("/api/v1/admin/media", data={"file": (io.BytesIO(b"x"), "run.exe")},
                       content_type="multipart/form-data")
    assert bad.get_json()["error"]["message"] == "“run.exe”: this file type is not allowed."
    ok = coadmin.post("/api/v1/admin/media", data={"file": (io.BytesIO(b"%PDF-1.4"), "notes.pdf")},
                      content_type="multipart/form-data")
    assert ok.status_code == 201 and ok.get_json()["kind"] == "pdf"


def test_referral_claim(app, client, member):
    from tests.conftest import login
    code = member.get("/api/v1/me/referrals").get_json()["code"]
    client.post("/api/v1/auth/register", json={
        "name": "Friend One", "email": "friend@example.com", "phone": "9876543210",
        "password": "Friend@123", "referralCode": code})
    friend = login(app.test_client(), ("friend@example.com", "Friend@123"))
    rows = member.get("/api/v1/me/referrals").get_json()["friends"]
    assert rows[0]["status"] == "joined"
    payment = friend.post("/api/v1/checkout/orders", json={"priceIds": ["prc_py_90"]}).get_json()
    friend.post("/api/v1/checkout/verify", json={"paymentId": payment["paymentId"]})
    claimed = member.post(f"/api/v1/me/referrals/{rows[0]['friendId']}/claim")
    assert claimed.status_code == 201 and claimed.get_json()["value"] == 10000
    assert member.post(f"/api/v1/me/referrals/{rows[0]['friendId']}/claim").status_code == 422
