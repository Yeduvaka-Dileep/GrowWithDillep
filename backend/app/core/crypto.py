"""Field-level encryption of personal data (BACKEND_ARCHITECTURE §8).

* AES-256-GCM with a random 96-bit nonce per value.
* Data keys are derived from one root key with HKDF-SHA256, one per key version, so keys can be
  rotated: values carry their version (`v1:` prefix) and old versions stay readable.
* Associated data (AAD) binds a ciphertext to its column, so a value cannot be moved to another
  column or row type unnoticed.
* Blind indexes (HMAC-SHA256 with a separate derived key) allow exact-match lookups, e.g. login by
  email, without storing the email in clear.

The root key lives outside the database: a file (`ROOT_KEY_FILE`) or a cloud KMS later. A stolen
database dump or backup therefore reveals no personal data.
"""

import base64
import hashlib
import hmac
import os
from functools import lru_cache
from pathlib import Path

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

ACTIVE_VERSION = 1
_root_key: bytes | None = None


def load_root_key(path: str, *, create: bool) -> None:
    """Load the 32-byte root key; locally it is created on first run."""
    global _root_key
    key_file = Path(path)
    if not key_file.exists():
        if not create:
            raise RuntimeError(f"Encryption root key not found at {key_file}")
        key_file.parent.mkdir(parents=True, exist_ok=True)
        key_file.write_text(base64.b64encode(os.urandom(32)).decode(), encoding="utf-8")
    raw = base64.b64decode(key_file.read_text(encoding="utf-8").strip())
    if len(raw) != 32:
        raise RuntimeError("The encryption root key must be 32 bytes (base64).")
    _root_key = raw
    _derive.cache_clear()


def use_root_key(raw: bytes) -> None:
    """Tests: use an in-memory key."""
    global _root_key
    _root_key = raw
    _derive.cache_clear()


@lru_cache(maxsize=16)
def _derive(purpose: str, version: int, length: int = 32) -> bytes:
    if _root_key is None:
        raise RuntimeError("Encryption root key is not loaded.")
    return HKDF(
        algorithm=hashes.SHA256(), length=length, salt=None,
        info=f"{purpose}:v{version}".encode(),
    ).derive(_root_key)


def derive_bytes(purpose: str, length: int) -> bytes:
    """Secret bytes for another part of the app (e.g. `sealed.py`), one set per purpose."""
    return _derive(purpose, 1, length)


def encrypt(plaintext: str | None, aad: str) -> str | None:
    if plaintext is None:
        return None
    nonce = os.urandom(12)
    key = _derive("data", ACTIVE_VERSION)
    sealed = AESGCM(key).encrypt(nonce, plaintext.encode("utf-8"), aad.encode())
    return f"v{ACTIVE_VERSION}:" + base64.urlsafe_b64encode(nonce + sealed).decode()


def decrypt(token: str | None, aad: str) -> str | None:
    if token is None:
        return None
    version_part, _, payload = token.partition(":")
    version = int(version_part.removeprefix("v"))
    raw = base64.urlsafe_b64decode(payload)
    key = _derive("data", version)
    return AESGCM(key).decrypt(raw[:12], raw[12:], aad.encode()).decode("utf-8")


def blind_index(value: str, purpose: str) -> str:
    """Deterministic keyed hash for exact-match lookups (never reversible)."""
    key = _derive(f"bidx:{purpose}", 1)
    return hmac.new(key, value.encode("utf-8"), hashlib.sha256).hexdigest()


def needs_rotation(token: str | None) -> bool:
    return bool(token) and not token.startswith(f"v{ACTIVE_VERSION}:")
