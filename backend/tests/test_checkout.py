from app.extensions import db
from app.models import Entitlement, Order, User


def test_pay_one_plan_with_coupon_grants_access(student, app):
    offers = student.get("/api/v1/checkout/offers").get_json()
    assert any(o["code"] == "WELCOME20" for o in offers)
    check = student.post("/api/v1/checkout/coupons/validate",
                         json={"code": " welcome20 ", "priceIds": ["prc_py_90"]}).get_json()
    assert check["ok"] and check["discountPaise"] > 0
    started = student.post("/api/v1/checkout/orders",
                           json={"priceIds": ["prc_py_90"], "couponCode": "WELCOME20"})
    assert started.status_code == 201
    payment = started.get_json()
    assert payment["amountPaise"] == check["totalPaise"]
    done = student.post("/api/v1/checkout/verify", json={"paymentId": payment["paymentId"]})
    assert done.status_code == 200
    [order] = done.get_json()["orders"]
    assert order["status"] == "paid" and order["couponCode"] == "WELCOME20"
    assert order["accessUntil"]
    library = student.get("/api/v1/me/library").get_json()
    assert any(e["resource"]["id"] == "crs_python" for e in library)
    again = student.post("/api/v1/checkout/coupons/validate",
                         json={"code": "WELCOME20", "priceIds": ["prc_py_90"]})
    assert again.status_code == 422
    assert again.get_json()["error"]["message"] == "You have already used this code."


def test_declined_payment_grants_nothing(member):
    payment = member.post("/api/v1/checkout/orders", json={"priceIds": ["prc_py_90"]}).get_json()
    declined = member.post("/api/v1/checkout/verify",
                           json={"paymentId": payment["paymentId"], "simulateFailure": True})
    assert declined.status_code == 402
    assert "No money was taken" in declined.get_json()["error"]["message"]
    assert member.get("/api/v1/me/library").get_json() == []
    orders = member.get("/api/v1/me/orders").get_json()
    assert orders[0]["status"] == "failed"


def test_cart_payment_makes_one_order_per_plan(member):
    member.put("/api/v1/me/cart", json={"items": [{"priceId": "prc_py_90"},
                                                  {"priceId": "prc_reason_60"}]})
    payment = member.post("/api/v1/checkout/orders",
                          json={"priceIds": ["prc_py_90", "prc_reason_60"]}).get_json()
    orders = member.post("/api/v1/checkout/verify",
                         json={"paymentId": payment["paymentId"]}).get_json()["orders"]
    assert len(orders) == 2 and orders[0]["groupId"] == orders[1]["groupId"]
    assert member.get("/api/v1/me/cart").get_json() == []


def test_two_plans_of_one_course_refused(member):
    response = member.post("/api/v1/checkout/orders", json={"priceIds": ["prc_ssc_30", "prc_ssc_180"]})
    assert response.status_code == 422
    assert response.get_json()["error"]["message"] == "Keep one plan per course in your cart."


def test_unknown_price_and_visitor_refused(member, visitor):
    assert member.post("/api/v1/checkout/orders", json={"priceIds": ["nope"]}).status_code == 422
    assert visitor.post("/api/v1/checkout/orders", json={"priceIds": ["prc_py_90"]}).status_code == 401


def test_targeted_offer_is_not_discoverable(member):
    response = member.post("/api/v1/checkout/coupons/validate",
                           json={"code": "PRIYA30", "priceIds": ["prc_py_90"]})
    assert response.get_json()["error"]["message"] == "This code is not valid."


def test_refund_removes_access_and_coadmin_cannot_refund(owner, coadmin, student, app):
    payment = student.post("/api/v1/checkout/orders", json={"priceIds": ["prc_py_90"]}).get_json()
    [order] = student.post("/api/v1/checkout/verify",
                           json={"paymentId": payment["paymentId"]}).get_json()["orders"]
    assert coadmin.post(f"/api/v1/admin/orders/{order['id']}/refund",
                        json={"reason": "Asked for it"}).status_code == 403
    short = owner.post(f"/api/v1/admin/orders/{order['id']}/refund", json={"reason": "no"})
    assert short.status_code == 422
    done = owner.post(f"/api/v1/admin/orders/{order['id']}/refund",
                      json={"reason": "Bought by mistake"}).get_json()
    assert done["order"]["status"] == "refunded" and done["removedAccess"] == 1
    ent = Entitlement.query.filter_by(order_id=order["id"]).one()
    assert ent.status == "revoked"
    twice = owner.post(f"/api/v1/admin/orders/{order['id']}/refund", json={"reason": "Again please"})
    assert twice.get_json()["error"]["message"] == "This order is already refunded."


def test_early_renewal_adds_to_current_end(student):
    library = {e["resource"]["id"]: e for e in student.get("/api/v1/me/library").get_json()}
    before = library["crs_ssc_cgl"]["expiresAt"]
    payment = student.post("/api/v1/checkout/orders", json={"priceIds": ["prc_ssc_30"]}).get_json()
    student.post("/api/v1/checkout/verify", json={"paymentId": payment["paymentId"]})
    after = {e["resource"]["id"]: e for e in student.get("/api/v1/me/library").get_json()}
    from app.core.clock import parse_iso
    gained = parse_iso(after["crs_ssc_cgl"]["expiresAt"]) - parse_iso(before)
    assert gained.days == 30


def test_orders_snapshot_and_receipt_only_own(student, member):
    payment = student.post("/api/v1/checkout/orders", json={"priceIds": ["prc_py_90"]}).get_json()
    [order] = student.post("/api/v1/checkout/verify",
                           json={"paymentId": payment["paymentId"]}).get_json()["orders"]
    assert student.get(f"/api/v1/checkout/orders/{order['id']}").status_code == 200
    assert member.get(f"/api/v1/checkout/orders/{order['id']}").status_code == 404
    assert db.session.get(Order, order["id"]).plan_label == order["planLabel"]
    assert User.query.count() > 0
