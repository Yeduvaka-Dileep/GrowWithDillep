"""Request parsing (Pydantic, camelCase JSON like the frontend) and small response helpers."""

from typing import TypeVar

from flask import request
from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from .errors import ApiError

M = TypeVar("M", bound=BaseModel)


class CamelModel(BaseModel):
    """Accepts `camelCase` keys (what the frontend sends) and snake_case in Python."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="ignore",
                              str_strip_whitespace=True)


def body(model: type[M], *, extra: dict | None = None) -> M:
    """The JSON body as `model`. `extra` adds fields that arrived another way (`sealed.py`)."""
    data = request.get_json(silent=True)
    if data is None:
        data = {}
    if not isinstance(data, dict):
        raise ApiError("The request body must be a JSON object.")
    return model.model_validate({**data, **(extra or {})})


def query_int(name: str, default: int, *, low: int, high: int) -> int:
    raw = request.args.get(name)
    try:
        value = int(raw) if raw not in (None, "") else default
    except ValueError:
        value = default
    return max(low, min(high, value))
