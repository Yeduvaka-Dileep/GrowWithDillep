"""Upload rules (port of frontend `admin/rules.ts` `classifyFile`)."""

MB = 1024 * 1024
MEDIA_RULES = {
    "video": ("Video", {"mp4", "mov", "m4v", "webm", "mkv"}, 4096),
    "audio": ("Audio", {"mp3", "m4a", "aac", "wav", "ogg"}, 500),
    "pdf": ("PDF", {"pdf"}, 200),
    "document": ("Document", {"doc", "docx", "ppt", "pptx", "xls", "xlsx", "odt", "odp", "ods",
                              "txt", "rtf"}, 100),
    "image": ("Image", {"jpg", "jpeg", "png", "webp", "gif", "avif"}, 20),
    "file": ("Other file", {"zip", "epub", "csv", "md"}, 500),
}
BLOCKED_EXTENSIONS = {"exe", "msi", "bat", "cmd", "com", "scr", "ps1", "vbs", "sh", "apk", "dll",
                      "jar", "js", "mjs", "html", "htm", "svg", "php"}


def extension_of(name: str) -> str:
    return name.rsplit(".", 1)[-1].lower() if "." in name else ""


def classify_file(name: str, size: int) -> tuple[str | None, str | None]:
    """(kind, None) when accepted, (None, reason) when refused."""
    ext = extension_of(name)
    if not ext or ext in BLOCKED_EXTENSIONS:
        return None, f"“{name}”: this file type is not allowed."
    kind = next((k for k, (_, exts, _) in MEDIA_RULES.items() if k != "file" and ext in exts), "file")
    label, _, max_mb = MEDIA_RULES[kind]
    if size == 0:
        return None, f"“{name}” is empty."
    if size > max_mb * MB:
        return None, f"“{name}” is larger than {max_mb} MB ({label} limit)."
    return kind, None
