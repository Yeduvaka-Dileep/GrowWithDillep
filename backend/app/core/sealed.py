"""Sealed passwords: the browser encrypts password fields before sending them.

HTTPS already encrypts the whole request on the way. Sealing also keeps a typed password out of
the browser's Network tab, HAR files, proxies and request logs. ECIES with standard parts:

1. `GET /auth/password-key` gives the server's P-256 public key and a signed challenge;
2. the browser makes a one-time key pair, derives an AES-256-GCM key (ECDH, then HKDF-SHA256) and
   sends `sealed: { key, iv, data }`, where `data` holds the challenge and the password fields;
3. `sealed_body()` opens it. A challenge works once and for 5 minutes, so a copied request cannot
   be sent again.

The private key is derived from the root key (`crypto.py`), so there is no extra secret to keep.
Requests with plain fields still work (scripts, tests); the website always seals.
"""

import base64
import binascii
import json
from datetime import timedelta
from functools import lru_cache
from typing import TypeVar

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
from flask import current_app, request
from itsdangerous import BadSignature, URLSafeTimedSerializer
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import OneTimeToken

from . import crypto
from .clock import utcnow
from .errors import ApiError
from .http import body
from .tokens import random_token, sha256

CONTEXT = b"password-seal:v1"
MAX_AGE_SECONDS = 300
PURPOSE = "password_seal"
# The only fields a sealed part may carry.
FIELDS = {"password", "currentPassword", "newPassword"}

M = TypeVar("M", bound=BaseModel)


@lru_cache(maxsize=4)
def _key_from(seed: bytes) -> ec.EllipticCurvePrivateKey:
    order = 0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551  # of P-256
    return ec.derive_private_key(int.from_bytes(seed, "big") % (order - 1) + 1, ec.SECP256R1())


def _private_key() -> ec.EllipticCurvePrivateKey:
    # 48 bytes: reducing them modulo the 32-byte order leaves no measurable bias.
    return _key_from(crypto.derive_bytes("password-seal", 48))


def _signer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt=PURPOSE)


def password_key() -> dict:
    """What the browser needs to seal one form."""
    public = _private_key().public_key().public_bytes(Encoding.X962, PublicFormat.UncompressedPoint)
    return {"publicKey": base64.b64encode(public).decode(),
            "challenge": _signer().dumps(random_token())}


def _expired() -> ApiError:
    return ApiError("The form was open too long. Please try again.", code="seal_expired")


def _use_challenge(challenge: str) -> None:
    try:
        _signer().loads(challenge, max_age=MAX_AGE_SECONDS)
    except BadSignature:  # also SignatureExpired
        raise _expired() from None
    now = utcnow()
    OneTimeToken.query.filter(OneTimeToken.purpose == PURPOSE,
                              OneTimeToken.expires_at <= now).delete()
    db.session.add(OneTimeToken(token_hash=sha256(challenge), purpose=PURPOSE, used_at=now,
                                expires_at=now + timedelta(seconds=MAX_AGE_SECONDS)))
    try:
        # Saved at once: the challenge stays used even when the request fails afterwards.
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise _expired() from None


def open_sealed(sealed: dict) -> dict:
    """The password fields inside `sealed`."""
    try:
        sender = base64.b64decode(sealed["key"], validate=True)
        iv = base64.b64decode(sealed["iv"], validate=True)
        data = base64.b64decode(sealed["data"], validate=True)
        peer = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), sender)
        shared = _private_key().exchange(ec.ECDH(), peer)
        key = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=CONTEXT).derive(shared)
        content = json.loads(AESGCM(key).decrypt(iv, data, CONTEXT))
        challenge = content["challenge"]
    except (KeyError, TypeError, ValueError, binascii.Error, InvalidTag):
        # E.g. the server's key changed since the page asked for it.
        raise _expired() from None
    _use_challenge(str(challenge))
    return {k: v for k, v in content.items() if k in FIELDS and isinstance(v, str)}


def sealed_body(model: type[M]) -> M:
    """`body()` for requests that carry a password: opens the sealed part first."""
    raw = request.get_json(silent=True)
    sealed = raw.get("sealed") if isinstance(raw, dict) else None
    return body(model, extra=open_sealed(sealed) if isinstance(sealed, dict) else None)
