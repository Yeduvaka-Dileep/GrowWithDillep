"""Readable random ids with a type prefix (`usr_…`, `crs_…`), the same style as the frontend."""

import secrets

_ALPHABET = "abcdefghijkmnopqrstuvwxyz23456789"


def new_id(prefix: str, length: int = 12) -> str:
    return f"{prefix}_" + "".join(secrets.choice(_ALPHABET) for _ in range(length))
