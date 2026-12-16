"""Entry point for servers: `gunicorn wsgi:app` (Linux) or `waitress-serve wsgi:app` (Windows)."""

from app import create_app

app = create_app()
