"""Time helpers. Everything is stored and compared in UTC; India time (IST) only for display rules."""

from datetime import datetime, timedelta, timezone

UTC = timezone.utc

IST = timezone(timedelta(hours=5, minutes=30))


def utcnow() -> datetime:
    return datetime.now(UTC)


def iso(value: datetime | None) -> str | None:
    """`2026-12-11T11:59:38.271Z`, like JavaScript's `toISOString()`."""
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=UTC)
    value = value.astimezone(UTC)
    return value.strftime("%Y-%m-%dT%H:%M:%S.") + f"{value.microsecond // 1000:03d}Z"


def parse_iso(value: str | None) -> datetime | None:
    if not value:
        return None
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)


def end_of_ist_day(value: datetime) -> datetime:
    """23:59:59.999 India time on the given date (used for "until a date")."""
    local = value.astimezone(IST)
    return local.replace(hour=23, minute=59, second=59, microsecond=999000).astimezone(UTC)
