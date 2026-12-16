"""API errors. Every error is JSON `{ "error": { "code", "message", "fields"? } }`.

Messages are written for people: the frontend shows them as they are.
"""

from flask import Flask, jsonify
from pydantic import ValidationError
from werkzeug.exceptions import HTTPException


class ApiError(Exception):
    status = 400
    code = "bad_request"

    def __init__(self, message: str, *, status: int | None = None, code: str | None = None,
                 fields: dict[str, str] | None = None):
        super().__init__(message)
        self.message = message
        if status is not None:
            self.status = status
        if code is not None:
            self.code = code
        self.fields = fields


class NotFound(ApiError):
    status, code = 404, "not_found"

    def __init__(self, message: str = "Not found."):
        super().__init__(message)


class Unauthorized(ApiError):
    status, code = 401, "unauthorized"

    def __init__(self, message: str = "Please log in again."):
        super().__init__(message)


class Forbidden(ApiError):
    status, code = 403, "forbidden"

    def __init__(self, message: str = "You do not have permission to do this."):
        super().__init__(message)


class Conflict(ApiError):
    status, code = 409, "conflict"


class Unprocessable(ApiError):
    """A business rule refused the change (the same sentences the frontend rules produce)."""

    status, code = 422, "rule"


def _body(code: str, message: str, fields: dict | None = None):
    error = {"code": code, "message": message}
    if fields:
        error["fields"] = fields
    return {"error": error}


def register_error_handlers(app: Flask) -> None:
    @app.errorhandler(ApiError)
    def api_error(err: ApiError):
        return jsonify(_body(err.code, err.message, err.fields)), err.status

    @app.errorhandler(ValidationError)
    def validation_error(err: ValidationError):
        fields: dict[str, str] = {}
        for item in err.errors():
            name = ".".join(str(part) for part in item["loc"]) or "body"
            fields.setdefault(name, item["msg"].removeprefix("Value error, "))
        first = next(iter(fields.values()), "Please check the form.")
        return jsonify(_body("validation", first, fields)), 422

    @app.errorhandler(HTTPException)
    def http_error(err: HTTPException):
        messages = {
            404: "Not found.",
            405: "Method not allowed.",
            413: "The file is too large.",
            429: "Too many attempts. Try again in a few minutes.",
        }
        code = err.code or 500
        return jsonify(_body(err.name.lower().replace(" ", "_"),
                             messages.get(code, err.description or err.name))), code

    @app.errorhandler(Exception)
    def unexpected(err: Exception):  # pragma: no cover - safety net
        app.logger.exception("Unhandled error")
        return jsonify(_body("server_error", "Something went wrong. Please try again.")), 500
