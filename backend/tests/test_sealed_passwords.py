"""Passwords sealed by the browser (`app/core/sealed.py`); `seal()` does what the website does."""

import base64
import json
import os
from datetime import timedelta

from tests.conftest import STUDENT
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

from app.models import OneTimeToken, User

CONTEXT = b"password-seal:v1"


def b64(raw: bytes) -> str:
    return base64.b64encode(raw).decode()


def seal(client, key=None, **fields):
    key = key or client.get("/api/v1/auth/password-key").get_json()
    server = ec.EllipticCurvePublicKey.from_encoded_point(
        ec.SECP256R1(), base64.b64decode(key["publicKey"]))
    own = ec.generate_private_key(ec.SECP256R1())
    secret = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=CONTEXT).derive(
        own.exchange(ec.ECDH(), server))
    iv = os.urandom(12)
    data = json.dumps({"challenge": key["challenge"], **fields}).encode()
    public = own.public_key().public_bytes(Encoding.X962, PublicFormat.UncompressedPoint)
    return {"key": b64(public), "iv": b64(iv),
            "data": b64(AESGCM(secret).encrypt(iv, data, CONTEXT))}


def log_in(client, sealed, email=STUDENT[0]):
    return client.post("/api/v1/auth/login", json={"email": email, "sealed": sealed})


def test_login_with_a_sealed_password(client):
    sealed = seal(client, password=STUDENT[1])
    assert STUDENT[1] not in json.dumps(sealed)
    assert log_in(client, sealed).status_code == 200
    wrong = log_in(client, seal(client, password="Wrong@1234"))
    assert wrong.status_code == 401


def test_a_copied_request_cannot_be_sent_again(client):
    sealed = seal(client, password=STUDENT[1])
    assert log_in(client, sealed).status_code == 200
    again = log_in(client, sealed)
    assert again.status_code == 400
    assert again.get_json()["error"]["code"] == "seal_expired"
    # Also when the first try failed.
    sealed = seal(client, password="Wrong@1234")
    assert log_in(client, sealed).status_code == 401
    assert log_in(client, sealed).get_json()["error"]["code"] == "seal_expired"


def test_old_or_changed_seals_are_refused(client, monkeypatch):
    from app.core import sealed as module

    key = client.get("/api/v1/auth/password-key").get_json()
    good = seal(client, key, password=STUDENT[1])
    broken = {**good, "data": b64(os.urandom(64))}
    for bad in (broken, {}, {"key": "x", "iv": "y", "data": "z"}, {**good, "key": b64(b"\x04" * 65)}):
        assert log_in(client, bad).get_json()["error"]["code"] == "seal_expired"
    forged = seal(client, {**key, "challenge": "made-up"}, password=STUDENT[1])
    assert log_in(client, forged).get_json()["error"]["code"] == "seal_expired"
    monkeypatch.setattr(module, "MAX_AGE_SECONDS", -1)
    assert log_in(client, good).get_json()["error"]["code"] == "seal_expired"


def test_used_challenges_are_cleaned_up(client, app):
    log_in(client, seal(client, password="x"))
    row = OneTimeToken.query.filter_by(purpose="password_seal").one()
    row.expires_at -= timedelta(hours=1)
    log_in(client, seal(client, password="x"))
    assert OneTimeToken.query.filter_by(purpose="password_seal").count() == 1


def test_sealed_part_only_carries_password_fields(client):
    sealed = seal(client, password="Strong1234", email="attacker@example.com", referralCode="X")
    made = client.post("/api/v1/auth/register", json={
        "name": "Asha Rao", "email": "asha@example.com", "phone": "9876543210", "sealed": sealed})
    assert made.status_code == 201
    assert made.get_json()["user"]["email"] == "asha@example.com"


def test_changing_password_and_email_with_sealed_fields(student, client):
    changed = student.post("/api/v1/me/password", json={
        "sealed": seal(client, currentPassword=STUDENT[1], newPassword="Changed123")})
    assert changed.status_code == 200, changed.get_json()
    moved = student.patch("/api/v1/me", json={
        "email": "moved@example.com", "sealed": seal(client, currentPassword="Changed123")})
    assert moved.get_json()["email"] == "moved@example.com"
    assert log_in(client, seal(client, password="Changed123"), "moved@example.com").status_code == 200


def test_reset_and_delete_with_sealed_fields(student, client, app):
    from app.extensions import db
    from app.modules.auth.routes import _one_time

    user = User.query.filter_by(id=student.get("/api/v1/me").get_json()["id"]).one()
    token = _one_time("reset_password", user, 1)
    db.session.commit()
    reset = client.post("/api/v1/auth/reset-password", json={
        "token": token, "sealed": seal(client, password="Another123")})
    assert reset.status_code == 200
    fresh = log_in(client, seal(client, password="Another123"))
    student.token = fresh.get_json()["accessToken"]
    gone = student.delete("/api/v1/me", json={
        "confirm": "DELETE", "sealed": seal(client, password="Another123")})
    assert gone.get_json() == {"ok": True}
