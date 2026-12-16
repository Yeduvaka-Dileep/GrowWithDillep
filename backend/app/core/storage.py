"""File storage behind one small interface: a local folder now, S3 / Cloudflare R2 later.

Files are never served by their storage path. Downloads use short-lived signed links
(`itsdangerous`), checked again when opened.
"""

from pathlib import Path

from flask import current_app
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer


def _root() -> Path:
    root = Path(current_app.config["STORAGE_DIR"])
    root.mkdir(parents=True, exist_ok=True)
    return root


def save(key: str, stream) -> int:
    target = _root() / key
    target.parent.mkdir(parents=True, exist_ok=True)
    size = 0
    with target.open("wb") as handle:
        while chunk := stream.read(1024 * 1024):
            handle.write(chunk)
            size += len(chunk)
    return size


def path_of(key: str) -> Path | None:
    target = (_root() / key).resolve()
    if _root().resolve() not in target.parents or not target.exists():
        return None
    return target


def delete(key: str) -> None:
    target = path_of(key)
    if target:
        target.unlink(missing_ok=True)


def _signer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="file-link")


def sign(data: dict) -> str:
    return _signer().dumps(data)


def unsign(token: str, max_age: int) -> dict | None:
    try:
        return _signer().loads(token, max_age=max_age)
    except (BadSignature, SignatureExpired):
        return None
