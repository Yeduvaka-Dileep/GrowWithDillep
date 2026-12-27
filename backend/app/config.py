"""Configuration from environment variables (12-factor). Every value has a safe local default.

Secrets may also be given as files (`<NAME>_FILE`, Docker secrets) in production.
"""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
INSTANCE_DIR = BASE_DIR / "instance"


def env(name: str, default: str | None = None) -> str | None:
    """Read `NAME`, or the contents of the file named by `NAME_FILE`."""
    file_path = os.environ.get(f"{name}_FILE")
    if file_path:
        return Path(file_path).read_text(encoding="utf-8").strip()
    return os.environ.get(name, default)


def env_bool(name: str, default: bool) -> bool:
    value = env(name)
    return default if value is None else value.strip().lower() in {"1", "true", "yes", "on"}


def env_int(name: str, default: int) -> int:
    value = env(name)
    return default if value in (None, "") else int(value)


def _database_uri() -> str:
    uri = env("DATABASE_URL") or f"sqlite:///{INSTANCE_DIR / 'app.db'}"
    if uri.startswith("postgres://"):
        return uri.replace("postgres://", "postgresql+psycopg://", 1)
    if uri.startswith("postgresql://"):
        return uri.replace("postgresql://", "postgresql+psycopg://", 1)
    return uri


class Config:
    APP_ENV = env("APP_ENV", "development")
    SITE_URL = env("SITE_URL", "http://localhost:5173")
    SECRET_KEY = env("SECRET_KEY", "dev-only-change-me")

    # Database: SQLite locally, PostgreSQL in production. Only this URL changes.
    SQLALCHEMY_DATABASE_URI = _database_uri()
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    # Rate limits: in memory locally, Redis in production (`redis://…`).
    RATELIMIT_STORAGE_URI = env("REDIS_URL", "memory://")
    RATELIMIT_ENABLED = env_bool("RATELIMIT_ENABLED", True)
    RATELIMIT_HEADERS_ENABLED = True

    # Tokens and sessions (BACKEND_ARCHITECTURE §6.5)
    ACCESS_TOKEN_MINUTES = env_int("ACCESS_TOKEN_MINUTES", 15)
    REFRESH_TOKEN_DAYS = env_int("REFRESH_TOKEN_DAYS", 30)
    STAFF_SESSION_HOURS = env_int("STAFF_SESSION_HOURS", 12)
    MAX_DEVICES = env_int("MAX_DEVICES", 2)
    COOKIE_SECURE = env_bool("COOKIE_SECURE", False)
    JWT_PRIVATE_KEY_FILE = env("JWT_PRIVATE_KEY_FILE", str(INSTANCE_DIR / "jwt_ed25519.pem"))
    STAFF_2FA_REQUIRED = env_bool("STAFF_2FA_REQUIRED", False)

    # Encryption of personal data (§8): root key (32 bytes, base64) + active key version
    ROOT_KEY_FILE = env("ROOT_KEY_FILE", str(INSTANCE_DIR / "root.key"))
    PASSWORD_PEPPER = env("PASSWORD_PEPPER", "")

    # Google sign-in (OpenID Connect). Empty = the Google button answers "not set up".
    # `strip()`: copied values often carry a space or a line break.
    GOOGLE_CLIENT_ID = (env("GOOGLE_CLIENT_ID") or "").strip()
    GOOGLE_CLIENT_SECRET = (env("GOOGLE_CLIENT_SECRET") or "").strip()
    GOOGLE_REDIRECT_URI = (env("GOOGLE_REDIRECT_URI") or "").strip() or (
        f"{SITE_URL.rstrip('/')}/api/v1/auth/google/callback"
    )

    # Payments: `mock` (local, instant) or `razorpay`
    PAYMENT_PROVIDER = env("PAYMENT_PROVIDER", "mock")
    RAZORPAY_KEY_ID = env("RAZORPAY_KEY_ID", "")
    RAZORPAY_KEY_SECRET = env("RAZORPAY_KEY_SECRET", "")
    RAZORPAY_WEBHOOK_SECRET = env("RAZORPAY_WEBHOOK_SECRET", "")
    GST_PERCENT = env_int("GST_PERCENT", 18)

    # Email: `console` (log + instance/outbox) or `smtp`
    EMAIL_PROVIDER = env("EMAIL_PROVIDER", "console")
    EMAIL_FROM = env("EMAIL_FROM", "no-reply@localhost")
    SMTP_HOST = (env("SMTP_HOST") or "").strip()
    SMTP_PORT = env_int("SMTP_PORT", 587)
    SMTP_USER = (env("SMTP_USER") or "").strip()
    SMTP_PASSWORD = (env("SMTP_PASSWORD") or "").strip()
    if SMTP_HOST == "smtp.gmail.com":
        # Google shows app passwords in groups of four; the spaces are not part of them.
        SMTP_PASSWORD = SMTP_PASSWORD.replace(" ", "")

    # Files: local folder (S3/R2 later through the same interface)
    STORAGE_DIR = env("STORAGE_DIR", str(BASE_DIR / "storage"))
    MAX_CONTENT_LENGTH = env_int("MAX_UPLOAD_MB", 4096) * 1024 * 1024

    # Staff accounts created by `flask seed` (LOGIN.md §9)
    SEED_ADMIN_NAME = env("SEED_ADMIN_NAME", "Dileep")
    SEED_ADMIN_EMAIL = env("SEED_ADMIN_EMAIL", "")
    SEED_ADMIN_PASSWORD = env("SEED_ADMIN_PASSWORD", "")
    SEED_COADMINS = [
        (
            env(f"SEED_COADMIN_{i}_NAME", ""),
            env(f"SEED_COADMIN_{i}_EMAIL", ""),
            env(f"SEED_COADMIN_{i}_PASSWORD", ""),
        )
        for i in (1, 2, 3, 4)
    ]

    JSON_SORT_KEYS = False


class TestConfig(Config):
    TESTING = True
    APP_ENV = "test"
    SQLALCHEMY_DATABASE_URI = "sqlite://"
    RATELIMIT_ENABLED = False
    PAYMENT_PROVIDER = "mock"
    EMAIL_PROVIDER = "memory"
    SEED_ADMIN_EMAIL = "owner@test.local"
    SEED_ADMIN_PASSWORD = "Owner@1234"
    SEED_COADMINS = [("Co Admin", "coadmin@test.local", "Coadmin@1234")]
