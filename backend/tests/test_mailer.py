"""Real email delivery, against a pretend mail server."""

import smtplib

import pytest

from app.core import mailer


@pytest.fixture
def smtp(app, monkeypatch, tmp_path):
    """Email switched to SMTP; `smtp["sent"]` collects what the mail server received."""
    state = {"sent": [], "login": None, "refuse": False}

    class FakeSMTP:
        def __init__(self, *_args, **_kwargs): pass
        def __enter__(self): return self
        def __exit__(self, *_): return None
        def starttls(self): pass
        def ehlo(self): pass
        def auth_plain(self): pass

        def auth(self, *_):
            if state["refuse"]:
                raise smtplib.SMTPAuthenticationError(535, b"not accepted")
            state["login"] = (self.user, self.password)

        def send_message(self, message): state["sent"].append(message)

    class Now:
        def submit(self, job, *args): job(*args)

    monkeypatch.setattr(mailer.smtplib, "SMTP", FakeSMTP)
    monkeypatch.setattr(mailer, "_worker", Now())
    monkeypatch.setattr(app, "instance_path", str(tmp_path))
    app.config.update(EMAIL_PROVIDER="smtp", SMTP_HOST="smtp.test", SMTP_USER="shop@test.in",
                      SMTP_PASSWORD="app-password", EMAIL_FROM="shop@test.in")
    state["outbox"] = tmp_path / "outbox"
    return state


def ask(client, email):
    return client.post("/api/v1/auth/forgot-password", json={"email": email})


def test_reset_link_is_emailed_to_the_account_owner(client, smtp):
    assert ask(client, "Student@Demo.in").status_code == 200
    [message] = smtp["sent"]
    assert smtp["login"] == ("shop@test.in", "app-password")
    assert message["To"] == "student@demo.in"
    assert "shop@test.in" in message["From"]
    text = message.get_body(("plain",)).get_content()
    html = message.get_body(("html",)).get_content()
    assert "/reset-password?token=" in text and "1 hour" in text
    assert "/reset-password?token=" in html

    # Unknown address: same answer, nothing sent.
    assert ask(client, "nobody@demo.in").get_json() == ask(client, "student@demo.in").get_json()
    assert all(m["To"] == "student@demo.in" for m in smtp["sent"])


def test_a_refused_login_does_not_break_the_page(client, smtp):
    smtp["refuse"] = True
    assert ask(client, "student@demo.in").status_code == 200
    assert smtp["sent"] == []
    assert len(list(smtp["outbox"].iterdir())) == 1


def test_missing_email_login_is_said_openly(client, app, smtp):
    app.config["SMTP_PASSWORD"] = ""
    for email in ("student@demo.in", "nobody@demo.in"):
        answer = ask(client, email)
        assert answer.status_code == 503
        assert answer.get_json()["error"]["code"] == "email_not_configured"
