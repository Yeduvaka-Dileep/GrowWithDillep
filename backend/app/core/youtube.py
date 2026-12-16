"""YouTube links, as people copy them from the address bar or the Share button → the video id."""

import re
from urllib.parse import parse_qs, urlparse

_ID = re.compile(r"^[A-Za-z0-9_-]{11}$")
_HOSTS = {"youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com",
          "youtube-nocookie.com", "www.youtube-nocookie.com"}
INVALID = "Paste a link to one YouTube video, e.g. https://www.youtube.com/watch?v=…"


def youtube_id(link: str | None) -> str | None:
    """The 11-character video id, or None when the link is not a YouTube video."""
    text = (link or "").strip()
    if not text:
        return None
    try:
        url = urlparse(text if re.match(r"^https?://", text, re.I) else f"https://{text}")
        host = (url.hostname or "").lower()
    except ValueError:
        return None
    parts = [p for p in url.path.split("/") if p]
    found = None
    if host in ("youtu.be", "www.youtu.be"):
        found = parts[0] if parts else None
    elif host in _HOSTS:
        if parts[:1] == ["watch"]:
            found = (parse_qs(url.query).get("v") or [None])[0]
        elif len(parts) >= 2 and parts[0] in ("embed", "shorts", "live", "v"):
            found = parts[1]
    return found if found and _ID.match(found) else None


def youtube_url(video_id: str) -> str:
    return f"https://www.youtube.com/watch?v={video_id}"
