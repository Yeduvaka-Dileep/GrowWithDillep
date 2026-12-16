from app.models import User


def uid(email):
    return next(u.id for u in User.query.all() if u.email == email)


def course_draft(**overrides):
    draft = {
        "slug": "new-course", "title": "New course", "subtitle": "Sub", "description": ["Text"],
        "categoryId": "cat_govt", "visibility": "paid", "status": "draft", "level": "beginner",
        "language": "English", "imageUrl": None,
        "instructor": {"name": "A", "title": "B", "bio": "C"}, "outcomes": ["One"],
        "modules": [{"id": "m1", "title": "Module one", "lessons": [
            {"id": "l1", "title": "Lesson one", "kind": "article", "isPreview": False,
             "text": "Hello"}]}],
        "isFeatured": False, "plans": [],
    }
    return {**draft, **overrides}


def test_learners_get_404_for_admin(student):
    assert student.get("/api/v1/admin/users").status_code == 404


def test_course_with_plans_saved_together(coadmin, visitor):
    created = coadmin.post("/api/v1/admin/courses", json=course_draft(
        status="published", plans=[{"label": "90 days", "amountPaise": 49900,
                                     "validityDays": 90, "isRecommended": True}]))
    assert created.status_code == 201, created.get_json()
    data = created.get_json()
    assert data["product"]["isActive"] and data["product"]["prices"][0]["amountPaise"] == 49900
    catalog = visitor.get("/api/v1/catalog").get_json()
    assert any(c["slug"] == "new-course" for c in catalog["courses"])


def test_module_and_lesson_ids_are_per_course(coadmin):
    first = coadmin.post("/api/v1/admin/courses", json=course_draft(slug="first-course"))
    second = coadmin.post("/api/v1/admin/courses", json=course_draft(slug="second-course"))
    assert first.status_code == 201 and second.status_code == 201, second.get_json()
    again = coadmin.put(f"/api/v1/admin/courses/{second.get_json()['course']['id']}",
                        json=course_draft(slug="second-course", title="Renamed"))
    assert again.status_code == 200, again.get_json()


def test_paid_course_needs_plan_to_publish(coadmin):
    response = coadmin.post("/api/v1/admin/courses", json=course_draft(status="published"))
    assert response.get_json()["error"]["message"] == \
        "Add at least one plan (price) before publishing a paid course."


def test_slug_must_be_unique(coadmin):
    response = coadmin.post("/api/v1/admin/courses", json=course_draft(slug="ssc-cgl-complete-2027"))
    assert response.get_json()["error"]["message"] == \
        "Another course already uses this web address (slug)."


def test_editor_cannot_manage_free_resources(owner, app):
    from tests.conftest import login
    member_id = uid("member@demo.in")
    owner.put(f"/api/v1/admin/users/{member_id}/role", json={"role": "editor"})
    editor = login(app.test_client(), ("member@demo.in", "Demo@1234"))
    response = editor.post("/api/v1/admin/courses", json=course_draft(visibility="public"))
    assert response.status_code == 403
    assert response.get_json()["error"]["message"] == \
        "Only the admin and co-admins can manage free resources."


def test_delete_course_takes_product_off_sale(coadmin, visitor):
    assert coadmin.delete("/api/v1/admin/courses/crs_python").status_code == 200
    assert visitor.get("/api/v1/catalog/prices/prc_py_90").status_code == 404


def test_team_rules(owner, coadmin):
    owner_id = uid("owner@test.local")
    assert owner.put(f"/api/v1/admin/users/{owner_id}/role", json={"role": None}).get_json()[
        "error"]["message"] == "You cannot change your own role."
    assert coadmin.put(f"/api/v1/admin/users/{owner_id}/role", json={"role": None}).status_code == 403
    member = uid("member@demo.in")
    assert owner.put(f"/api/v1/admin/users/{member}/role", json={"role": "owner"}).get_json()[
        "error"]["message"] == "Ownership cannot be assigned from the admin panel."


def test_coadmin_cannot_restrict(coadmin):
    member = uid("member@demo.in")
    response = coadmin.post(f"/api/v1/admin/users/{member}/restrict",
                            json={"restrict": True, "reason": "Testing it"})
    assert response.status_code == 403


def test_grant_extend_revoke_restore(coadmin, member):
    member_id = uid("member@demo.in")
    granted = coadmin.post("/api/v1/admin/access", json={
        "userId": member_id, "resourceId": "crs_reasoning", "validityDays": 30,
        "label": "Scholarship"})
    assert granted.status_code == 201
    ent = granted.get_json()
    assert member.get("/api/v1/me/library").get_json()[0]["productName"] == "Scholarship"
    assert coadmin.post(f"/api/v1/admin/access/{ent['id']}/extend", json={"days": 10}).status_code == 200
    assert coadmin.post(f"/api/v1/admin/access/{ent['id']}/revoke").get_json()["status"] == "revoked"
    assert coadmin.post(f"/api/v1/admin/access/{ent['id']}/extend", json={"days": 10}).get_json()[
        "error"]["message"] == "Restore this access before extending it."
    assert coadmin.post(f"/api/v1/admin/access/{ent['id']}/restore").get_json()["status"] == "active"


def test_bulk_grant_skips_restricted(owner):
    ids = [u.id for u in User.query.all() if not u.admin_role]
    result = owner.post("/api/v1/admin/bulk/access", json={
        "userIds": ids, "action": "grant", "resourceId": "crs_reasoning", "validityDays": 7,
        "label": "Batch"}).get_json()
    assert result["done"]
    assert all(s["reason"] == "Account is restricted" for s in result["skipped"])


def test_reminders_one_per_person_and_audit(owner, student):
    ents = [e["id"] for e in student.get("/api/v1/me/library").get_json()]
    result = owner.post("/api/v1/admin/renewals/reminders", json={"entitlementIds": ents}).get_json()
    assert result["done"] == ["Priya Sharma"]
    audit = owner.get("/api/v1/admin/audit").get_json()
    assert audit[0]["action"] == "access.reminded"


def test_offers_admin(owner, coadmin):
    payload = {"code": "monsoon25", "discountType": "percent", "value": 25,
               "showAtCheckout": True}
    assert coadmin.post("/api/v1/admin/offers", json=payload).status_code == 403
    created = owner.post("/api/v1/admin/offers", json=payload).get_json()
    assert created["code"] == "MONSOON25"
    assert owner.post("/api/v1/admin/offers", json=payload).status_code == 422


def test_bootstrap_by_role(visitor, student, coadmin, owner):
    public = visitor.get("/api/v1/bootstrap").get_json()
    assert public["me"] is None and public["admin"] is None
    assert all(c["status"] == "published" for c in public["catalog"]["courses"])
    mine = student.get("/api/v1/bootstrap").get_json()
    assert mine["me"]["entitlements"] and mine["admin"] is None
    co = coadmin.get("/api/v1/bootstrap").get_json()["admin"]
    assert "orders" in co and "accounts" in co
    assert all(a["action"] == "access.reminded" for a in co["audit"])
    assert any(c["status"] == "draft" for c in
               coadmin.get("/api/v1/bootstrap").get_json()["catalog"]["courses"])
