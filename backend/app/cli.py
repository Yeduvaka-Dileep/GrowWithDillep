"""`flask` commands: create tables, seed, rotate the encryption key version."""

import smtplib

import click
from flask import Flask

from .extensions import db


def register_cli(app: Flask) -> None:
    @app.cli.command("init-db")
    def init_db():
        """Create all tables (quick local start; production uses `flask db upgrade`)."""
        db.create_all()
        click.echo("Tables created.")

    @app.cli.command("seed")
    @click.option("--demo", is_flag=True, help="Also add sample courses, learners and orders.")
    def seed(demo: bool):
        """Staff accounts from .env and the site content. Safe to run again."""
        from .seed.loader import run

        db.create_all()
        run(demo)
        click.echo("Seed finished." + (" Demo data included." if demo else ""))

    @app.cli.command("check-google")
    def check_google():
        """Is Google sign-in set up correctly? Shows the redirect address to register."""
        from .modules.auth.google import check_credentials

        ok, message = check_credentials()
        click.echo(("OK: " if ok else "PROBLEM: ") + message)
        click.echo("Authorised redirect URI (must be in the OAuth client exactly like this):")
        click.echo(f"  {app.config['GOOGLE_REDIRECT_URI']}")
        if not ok:
            raise SystemExit(1)

    @app.cli.command("check-email")
    @click.option("--to", help="Also send a test email to this address.")
    def check_email(to: str | None):
        """Does the mail server accept the login in .env?"""
        from .core import mailer

        if app.config["EMAIL_PROVIDER"] != "smtp" or not mailer.is_ready():
            click.echo("PROBLEM: set EMAIL_PROVIDER=smtp and SMTP_PASSWORD in backend/.env.")
            raise SystemExit(1)
        text = "This is a test. Emails from the website work."
        message = mailer._message(to, "Test email", text, None) if to else None
        try:
            mailer.deliver(app, message)
        except (smtplib.SMTPException, OSError) as error:
            click.echo(f"PROBLEM: {error}")
            if isinstance(error, smtplib.SMTPAuthenticationError):
                click.echo("Gmail needs an app password, not the normal password:\n"
                           "  https://myaccount.google.com/apppasswords")
            raise SystemExit(1) from None
        click.echo("OK: the mail server accepts the login." + (f" Test sent to {to}." if to else ""))

    @app.cli.command("reencrypt")
    def reencrypt():
        """After raising the key version: re-encrypt personal data with the newest key."""
        from .core import crypto
        from .models import User

        count = 0
        for user in User.query.all():
            if crypto.needs_rotation(user.email_enc):
                user.email, user.name, user.phone = user.email, user.name, user.phone
                user.profile = user.profile
                count += 1
        db.session.commit()
        click.echo(f"Re-encrypted {count} users.")
