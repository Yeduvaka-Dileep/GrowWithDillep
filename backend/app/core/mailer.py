"""Outgoing email. Locally (`console`) messages are written to `instance/outbox/`, so verification
and reset links can be opened by hand. `smtp` sends for real, in the background: the request does
not wait for the mail server, and its timing does not reveal whether an account exists."""

import smtplib
from concurrent.futures import ThreadPoolExecutor
from email.message import EmailMessage
from email.utils import formataddr, parseaddr
from html import escape
from pathlib import Path

from flask import Flask, current_app

from .clock import utcnow
from .ids import new_id

SENT: list[dict] = []  # `memory` provider (tests)
# One worker: messages leave one after another, which mail servers prefer to many logins at once.
_worker = ThreadPoolExecutor(max_workers=1, thread_name_prefix="mail")


def is_ready() -> bool:
    """False while `smtp` is chosen but its login is missing (then nothing can be sent)."""
    config = current_app.config
    return config["EMAIL_PROVIDER"] != "smtp" or bool(
        config["SMTP_HOST"] and (config["SMTP_PASSWORD"] or not config["SMTP_USER"]))


def send_email(to: str, subject: str, text: str, button: tuple[str, str] | None = None) -> None:
    """`button` = (label, link): shown as a button, with the plain text as the fallback."""
    provider = current_app.config["EMAIL_PROVIDER"]
    if provider == "memory":
        SENT.append({"to": to, "subject": subject, "text": text})
    elif provider == "smtp" and is_ready():
        message = _message(to, subject, text, button)
        _worker.submit(_deliver_or_log, current_app._get_current_object(), message)
    else:
        if provider == "smtp":
            current_app.logger.error("Email not sent: SMTP_PASSWORD is empty in backend/.env.")
        _to_outbox(current_app, to, subject, text)


def _site_name() -> str:
    from app.extensions import db
    from app.models import SiteSetting
    brand = db.session.get(SiteSetting, "brand")
    return (brand.value or {}).get("name", "") if brand else ""


def _message(to: str, subject: str, text: str, button: tuple[str, str] | None) -> EmailMessage:
    name, address = parseaddr(current_app.config["EMAIL_FROM"])
    message = EmailMessage()
    message["From"] = formataddr((name or _site_name(), address))
    message["To"], message["Subject"] = to, subject
    message.set_content(text)
    if button:
        label, link = button
        paragraphs = "".join(f"<p>{escape(p)}</p>" for p in text.split("\n\n") if link not in p)
        message.add_alternative(
            '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5">'
            f'<p><a href="{escape(link)}" style="display:inline-block;padding:12px 20px;'
            'border-radius:8px;background:#1f3a8a;color:#ffffff;text-decoration:none">'
            f"{escape(label)}</a></p>{paragraphs}"
            f'<p style="font-size:13px;color:#555555">Or copy this link: {escape(link)}</p></div>',
            subtype="html")
    return message


def deliver(app: Flask, message: EmailMessage | None) -> None:
    """Logs in to the mail server and sends. `None` only checks the login."""
    config = app.config
    with smtplib.SMTP(config["SMTP_HOST"], config["SMTP_PORT"], timeout=20) as smtp:
        smtp.starttls()
        smtp.ehlo()
        if config["SMTP_USER"]:
            # One method only: after a refusal Gmail hangs up, which would hide the real reason.
            smtp.user, smtp.password = config["SMTP_USER"], config["SMTP_PASSWORD"]
            smtp.auth("PLAIN", smtp.auth_plain)
        if message is not None:
            smtp.send_message(message)


def _deliver_or_log(app: Flask, message: EmailMessage) -> None:
    try:
        deliver(app, message)
    except (smtplib.SMTPException, OSError) as error:
        app.logger.error("Email “%s” was not sent: %s", message["Subject"], error)
        if app.config["APP_ENV"] != "production":
            body = message.get_body(("plain",))
            _to_outbox(app, message["To"], message["Subject"], body.get_content() if body else "")


def _to_outbox(app: Flask, to: str, subject: str, text: str) -> None:
    outbox = Path(app.instance_path) / "outbox"
    outbox.mkdir(parents=True, exist_ok=True)
    stamp = utcnow().strftime("%Y%m%d-%H%M%S")
    (outbox / f"{stamp}-{new_id('mail', 6)}.txt").write_text(
        f"To: {to}\nSubject: {subject}\n\n{text}\n", encoding="utf-8")
    app.logger.info("Email “%s” written to instance/outbox", subject)
