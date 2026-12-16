"""Every test gets a fresh in-memory database seeded with the demo data (same as `flask seed --demo`)."""

import os

import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

from app import create_app
from app.config import TestConfig
from app.core import crypto, mailer, passwords, tokens
from app.extensions import db

DEMO_PASSWORD = "Demo@1234"
OWNER = ("owner@test.local", "Owner@1234")
COADMIN = ("coadmin@test.local", "Coadmin@1234")
STUDENT = ("student@demo.in", DEMO_PASSWORD)
MEMBER = ("member@demo.in", DEMO_PASSWORD)

_KEY = Ed25519PrivateKey.generate()
passwords.use_fast_hashing()


@pytest.fixture()
def app(tmp_path):
    class Config(TestConfig):
        STORAGE_DIR = str(tmp_path / "storage")

    crypto.use_root_key(os.urandom(32))
    tokens.use_signing_key(_KEY)
    application = create_app(Config)
    application.instance_path = str(tmp_path)
    with application.app_context():
        from app.seed.loader import run
        db.create_all()
        run(demo=True)
        mailer.SENT.clear()
        yield application
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


class Api:
    """A logged-in (or anonymous) client that sends the Bearer token."""

    def __init__(self, client, token=None):
        self.client = client
        self.token = token

    def _headers(self):
        return {"Authorization": f"Bearer {self.token}"} if self.token else {}

    def get(self, url, **kw):
        return self.client.get(url, headers=self._headers(), **kw)

    def post(self, url, json=None, **kw):
        return self.client.post(url, json=json, headers=self._headers(), **kw)

    def put(self, url, json=None, **kw):
        return self.client.put(url, json=json, headers=self._headers(), **kw)

    def patch(self, url, json=None, **kw):
        return self.client.patch(url, json=json, headers=self._headers(), **kw)

    def delete(self, url, json=None, **kw):
        return self.client.delete(url, json=json, headers=self._headers(), **kw)


def login(client, credentials) -> Api:
    email, password = credentials
    response = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200, response.get_json()
    return Api(client, response.get_json()["accessToken"])


@pytest.fixture()
def owner(app):
    return login(app.test_client(), OWNER)


@pytest.fixture()
def coadmin(app):
    return login(app.test_client(), COADMIN)


@pytest.fixture()
def student(app):
    return login(app.test_client(), STUDENT)


@pytest.fixture()
def member(app):
    return login(app.test_client(), MEMBER)


@pytest.fixture()
def visitor(client):
    return Api(client)
