from datetime import timedelta

import pytest

from app.core import mailer
from app.core.clock import utcnow
from app.extensions import db
from app.models import OneTimeToken, User
from tests.conftest import OWNER, STUDENT, login


def register(client, **overrides):
    payload = {"name": "Asha Kumar", "email": "asha@example.com", "phone": "98765 43210",
               "password": "Secret@123", "acceptTerms": True, **overrides}
    return client.post("/api/v1/auth/register", json=payload)


def test_register_creates_session_cookie_and_sends_verification(client):
    response = register(client)
    assert response.status_code == 201
    data = response.get_json()
    assert data["user"]["email"] == "asha@example.com"
    assert data["user"]["phone"] == "+91 98765 43210"
    assert data["user"]["permissions"] == []
    assert "rt=" in response.headers["Set-Cookie"] and "HttpOnly" in response.headers["Set-Cookie"]
    assert mailer.SENT[-1]["subject"] == "Confirm your email"


def test_register_rules(client):
    assert register(client, password="weakpass").status_code == 400
    assert register(client, phone="12345").get_json()["error"]["message"] == \
        "Enter a valid 10-digit mobile number."
    assert register(client, email="x@mailinator.com").status_code == 400
    register(client)
    duplicate = register(client, email="ASHA@example.com")
    assert duplicate.status_code == 409


def test_personal_data_is_encrypted_at_rest(app, client):
    register(client)
    row = db.session.execute(db.text("SELECT email_enc, name_enc, phone_enc FROM users "
                                     "WHERE email_enc LIKE 'v1:%' LIMIT 50")).all()
    blob = " ".join(" ".join(x or "" for x in r) for r in row)
    assert "asha@example.com" not in blob and "Asha" not in blob and "98765" not in blob


def test_login_same_error_for_unknown_email_and_wrong_password(client):
    wrong = client.post("/api/v1/auth/login", json={"email": OWNER[0], "password": "Nope@1234"})
    unknown = client.post("/api/v1/auth/login", json={"email": "who@x.com", "password": "Nope@1234"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.get_json()["error"]["message"] == unknown.get_json()["error"]["message"] == \
        "Incorrect email or password."


def test_staff_login_returns_permissions(owner):
    me = owner.get("/api/v1/me").get_json()
    assert me["adminRole"] == "owner"
    assert "admins.manage" in me["permissions"]


def test_refresh_rotates_and_reuse_revokes_session(client):
    register(client)
    first = client.post("/api/v1/auth/refresh")
    assert first.status_code == 200
    old_cookie = None
    # The test client keeps the newest cookie; replaying an old one must fail and end the session.
    for header in first.headers.getlist("Set-Cookie"):
        old_cookie = header.split(";")[0].split("=", 1)[1]
    second = client.post("/api/v1/auth/refresh")
    assert second.status_code == 200
    import datetime
    from app.models import RefreshToken
    from app.core.tokens import sha256
    row = db.session.get(RefreshToken, sha256(old_cookie))
    row.used_at = row.used_at - datetime.timedelta(minutes=5)
    db.session.commit()
    client.set_cookie("rt", old_cookie)
    replay = client.post("/api/v1/auth/refresh")
    assert replay.status_code == 401


def test_logout_ends_session(client):
    register(client)
    assert client.post("/api/v1/auth/logout").status_code == 200
    assert client.post("/api/v1/auth/refresh").status_code == 401


def test_restricted_account_cannot_log_in(app, owner, client):
    target = next(u for u in User.query.all() if u.email == "member@demo.in")
    response = owner.post(f"/api/v1/admin/users/{target.id}/restrict",
                          json={"restrict": True, "reason": "Shared the account"})
    assert response.status_code == 200
    blocked = client.post("/api/v1/auth/login",
                          json={"email": "member@demo.in", "password": "Demo@1234"})
    assert blocked.status_code == 403
    assert "restricted by the admin" in blocked.get_json()["error"]["message"]


def test_password_reset_flow(client):
    register(client)
    client.post("/api/v1/auth/forgot-password", json={"email": "asha@example.com"})
    link = mailer.SENT[-1]["text"]
    token = link.split("token=")[1].split()[0]
    assert client.post("/api/v1/auth/reset-password",
                       json={"token": token, "password": "Better@456"}).status_code == 200
    assert client.post("/api/v1/auth/reset-password",
                       json={"token": token, "password": "Better@456"}).status_code == 400
    assert login(client, ("asha@example.com", "Better@456")).token


def test_reset_link_lasts_one_hour_and_all_links_end_after_use(client, app):
    register(client)
    tokens = []
    for _ in range(2):
        client.post("/api/v1/auth/forgot-password", json={"email": "asha@example.com"})
        tokens.append(mailer.SENT[-1]["text"].split("token=")[1].split()[0])
    with app.app_context():
        for row in OneTimeToken.query.filter_by(purpose="reset_password"):
            minutes = (row.expires_at - utcnow()).total_seconds() / 60
            assert 59 < minutes <= 60

    def reset(token):
        return client.post("/api/v1/auth/reset-password",
                           json={"token": token, "password": "Better@456"}).status_code

    assert reset(tokens[1]) == 200
    assert reset(tokens[0]) == 400

    client.post("/api/v1/auth/forgot-password", json={"email": "asha@example.com"})
    late = mailer.SENT[-1]["text"].split("token=")[1].split()[0]
    with app.app_context():
        OneTimeToken.query.filter_by(used_at=None, purpose="reset_password").update(
            {"expires_at": utcnow() - timedelta(seconds=1)})
        db.session.commit()
    assert reset(late) == 400


def test_device_limit_signs_out_oldest(client, app):
    register(client)
    sessions = [login(app.test_client(), ("asha@example.com", "Secret@123")) for _ in range(2)]
    # register + 2 logins = 3 sessions; the limit is 2, so the first one is gone.
    first = client.post("/api/v1/auth/refresh")
    assert first.status_code == 401
    assert sessions[-1].get("/api/v1/me").status_code == 200


def test_google_not_configured_redirects_to_login(client):
    response = client.get("/api/v1/auth/google/start?next=/courses")
    assert response.status_code == 302
    assert "error=google_not_configured" in response.headers["Location"]


def _google_round_trip(client, app, monkeypatch, claims, next_path="/courses"):
    """Runs start → (Google) → callback with Google's answer replaced by `claims`."""
    from urllib.parse import parse_qs, urlparse

    from app.modules.auth import google
    app.config.update(GOOGLE_CLIENT_ID="test-client", GOOGLE_CLIENT_SECRET="test-secret")
    monkeypatch.setattr(google, "exchange_code", lambda code, verifier, nonce: claims)
    start = client.get(f"/api/v1/auth/google/start?next={next_path}")
    assert start.status_code == 302 and "accounts.google.com" in start.headers["Location"]
    state = parse_qs(urlparse(start.headers["Location"]).query)["state"][0]
    return client.get(f"/api/v1/auth/google/callback?state={state}&code=abc")


def test_google_sign_up_creates_learner_and_asks_for_goals(client, app, monkeypatch):
    claims = {"sub": "g-123", "email": "Neha@Example.com", "email_verified": True, "name": "Neha"}
    response = _google_round_trip(client, app, monkeypatch, claims)
    assert response.status_code == 302
    assert response.headers["Location"].endswith("/auth/complete?next=%2Fwelcome%3Fnext%3D%252Fcourses")
    assert "rt=" in response.headers["Set-Cookie"]
    refreshed = client.post("/api/v1/auth/refresh")
    assert refreshed.status_code == 200
    me = client.get("/api/v1/me", headers={
        "Authorization": f"Bearer {refreshed.get_json()['accessToken']}"}).get_json()
    assert me["email"] == "neha@example.com" and me["name"] == "Neha"
    # The second time the same Google account just logs in (no goals step).
    client.post("/api/v1/auth/logout")
    again = _google_round_trip(client, app, monkeypatch, claims)
    assert again.headers["Location"].endswith("/auth/complete?next=%2Fcourses")


def test_google_never_takes_over_an_unverified_account(client, app, monkeypatch):
    register(client, email="victim@example.com")
    client.post("/api/v1/auth/logout")
    claims = {"sub": "g-999", "email": "victim@example.com", "email_verified": True, "name": "X"}
    response = _google_round_trip(client, app, monkeypatch, claims)
    assert "error=link_requires_password" in response.headers["Location"]


def test_google_state_is_single_use(client, app, monkeypatch):
    claims = {"sub": "g-1", "email": "a@example.com", "email_verified": True, "name": "A"}
    _google_round_trip(client, app, monkeypatch, claims)
    forged = client.get("/api/v1/auth/google/callback?state=forged&code=abc")
    assert "error=google_expired" in forged.headers["Location"]
    state = client.get_cookie("g_state", path="/api/v1/auth/google").value
    replay = client.get(f"/api/v1/auth/google/callback?state={state}&code=abc")
    assert "error=google_expired" in replay.headers["Location"]


def test_google_callback_only_works_in_the_browser_that_started(client, app, monkeypatch):
    from app.modules.auth import google
    app.config.update(GOOGLE_CLIENT_ID="test-client", GOOGLE_CLIENT_SECRET="test-secret")
    monkeypatch.setattr(google, "exchange_code", lambda *a: {
        "sub": "g-attacker", "email": "attacker@example.com", "email_verified": True, "name": "A"})
    client.get("/api/v1/auth/google/start?next=/")
    state = client.get_cookie("g_state", path="/api/v1/auth/google").value
    victim = app.test_client().get(f"/api/v1/auth/google/callback?state={state}&code=abc")
    assert "error=google_expired" in victim.headers["Location"]


def test_google_cancel_goes_back_to_the_same_page(client, app):
    app.config.update(GOOGLE_CLIENT_ID="test-client", GOOGLE_CLIENT_SECRET="test-secret")
    client.get("/api/v1/auth/google/start?next=/courses")
    state = client.get_cookie("g_state", path="/api/v1/auth/google").value
    back = client.get(f"/api/v1/auth/google/callback?state={state}&error=access_denied")
    assert back.headers["Location"].endswith("/login?error=google_cancelled&next=%2Fcourses")


def test_google_is_connected_after_logging_in_with_the_password(client, app, monkeypatch):
    claims = {"sub": "g-42", "email": "neha@example.com", "email_verified": True, "name": "Neha"}
    register(client, email="neha@example.com")
    client.post("/api/v1/auth/logout")
    _google_round_trip(client, app, monkeypatch, claims)
    # Someone else logging in on this browser gets nothing connected.
    client.post("/api/v1/auth/login", json={"email": STUDENT[0], "password": STUDENT[1]})
    assert "error=link" in _google_round_trip(client, app, monkeypatch, claims).headers["Location"]
    own = client.post("/api/v1/auth/login",
                      json={"email": "neha@example.com", "password": "Secret@123"})
    assert own.status_code == 200
    again = _google_round_trip(client, app, monkeypatch, claims)
    assert "/auth/complete" in again.headers["Location"]


class _Answer:
    def __init__(self, status, data):
        self.status_code, self.data, self.text = status, data, str(data)

    def json(self):
        return self.data


def _google_id_token(nonce, **changes):
    """An id_token signed like Google's, and the key that checks it."""
    import time

    import jwt
    from cryptography.hazmat.primitives.asymmetric import rsa

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    claims = {"iss": "https://accounts.google.com", "aud": "test-client", "sub": "g-7",
              "email": "real@example.com", "email_verified": True, "name": "Real",
              "nonce": nonce, "iat": time.time(), "exp": time.time() + 600, **changes}
    return jwt.encode(claims, key, algorithm="RS256"), key.public_key()


@pytest.mark.parametrize(("changes", "result"), [
    ({}, "/auth/complete"),
    ({"aud": "someone-else"}, "error=google_failed"),
    ({"iss": "https://evil.example"}, "error=google_failed"),
    ({"nonce": "other"}, "error=google_failed"),
    ({"exp": 1}, "error=google_failed"),
    ({"email_verified": False}, "error=google_email_unverified"),
])
def test_google_code_exchange_and_token_checks(client, app, monkeypatch, changes, result):
    """The whole exchange with only Google's two web answers replaced."""
    from types import SimpleNamespace
    from urllib.parse import parse_qs, urlparse

    from app.modules.auth import google
    app.config.update(GOOGLE_CLIENT_ID="test-client", GOOGLE_CLIENT_SECRET="test-secret")
    start = client.get("/api/v1/auth/google/start?next=/")
    asked = {k: v[0] for k, v in parse_qs(urlparse(start.headers["Location"]).query).items()}
    assert asked["redirect_uri"] == app.config["GOOGLE_REDIRECT_URI"]
    token, public = _google_id_token(**{"nonce": asked["nonce"], **changes})
    sent = {}

    def post(url, data, timeout):
        sent.update(data)
        return _Answer(200, {"id_token": token})

    monkeypatch.setattr(google.requests, "post", post)
    monkeypatch.setattr(google, "_jwks_client", SimpleNamespace(
        get_signing_key_from_jwt=lambda _t: SimpleNamespace(key=public)))
    back = client.get(f"/api/v1/auth/google/callback?state={asked['state']}&code=abc")
    assert result in back.headers["Location"]
    import base64
    import hashlib
    proof = base64.urlsafe_b64encode(hashlib.sha256(sent["code_verifier"].encode()).digest())
    assert proof.rstrip(b"=").decode() == asked["code_challenge"]


@pytest.mark.parametrize(("answer", "ok"), [("invalid_grant", True), ("invalid_client", False),
                                            ("redirect_uri_mismatch", False)])
def test_check_google_command(app, monkeypatch, answer, ok):
    from app.modules.auth import google
    app.config.update(GOOGLE_CLIENT_ID="test-client", GOOGLE_CLIENT_SECRET="test-secret")
    monkeypatch.setattr(google.requests, "post", lambda *a, **k: _Answer(400, {"error": answer}))
    result = app.test_cli_runner().invoke(args=["check-google"])
    assert (result.exit_code == 0) is ok
    assert app.config["GOOGLE_REDIRECT_URI"] in result.output


def test_two_factor_for_staff(owner, app):
    import pyotp
    secret = owner.post("/api/v1/me/2fa/setup").get_json()["secret"]
    codes = owner.post("/api/v1/me/2fa/enable",
                       json={"code": pyotp.TOTP(secret).now()}).get_json()["recoveryCodes"]
    assert len(codes) == 10
    client = app.test_client()
    step = client.post("/api/v1/auth/login", json={"email": OWNER[0], "password": OWNER[1]})
    challenge = step.get_json()["challengeId"]
    assert step.get_json()["twoFactorRequired"] is True
    bad = client.post("/api/v1/auth/2fa/verify", json={"challengeId": challenge, "code": "000000"})
    assert bad.status_code == 400
    good = client.post("/api/v1/auth/2fa/verify",
                       json={"challengeId": challenge, "code": pyotp.TOTP(secret).now()})
    assert good.status_code == 200 and good.get_json()["accessToken"]
