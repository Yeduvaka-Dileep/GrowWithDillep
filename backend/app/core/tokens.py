"""Access tokens (JWT signed with Ed25519, 15 min) and opaque refresh / one-use tokens."""

import hashlib
import secrets
from datetime import timedelta
from pathlib import Path

import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

from .clock import utcnow

_private_key: Ed25519PrivateKey | None = None
_KID = "k1"
ISSUER = "learning-platform"


def load_signing_key(path: str, *, create: bool) -> None:
    global _private_key
    key_file = Path(path)
    if not key_file.exists():
        if not create:
            raise RuntimeError(f"JWT signing key not found at {key_file}")
        key_file.parent.mkdir(parents=True, exist_ok=True)
        key = Ed25519PrivateKey.generate()
        key_file.write_bytes(key.private_bytes(
            serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption()))
    _private_key = serialization.load_pem_private_key(key_file.read_bytes(), password=None)


def use_signing_key(key: Ed25519PrivateKey) -> None:
    global _private_key
    _private_key = key


def issue_access_token(*, user_id: str, session_id: str, token_version: int, minutes: int) -> str:
    now = utcnow()
    claims = {
        "iss": ISSUER, "sub": user_id, "sid": session_id, "ver": token_version,
        "iat": int(now.timestamp()), "exp": int((now + timedelta(minutes=minutes)).timestamp()),
    }
    return jwt.encode(claims, _private_key, algorithm="EdDSA", headers={"kid": _KID})


def decode_access_token(token: str) -> dict:
    return jwt.decode(token, _private_key.public_key(), algorithms=["EdDSA"], issuer=ISSUER,
                      options={"require": ["exp", "sub", "sid"]})


def random_token() -> str:
    """256 random bits, URL-safe."""
    return secrets.token_urlsafe(32)


def sha256(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()
