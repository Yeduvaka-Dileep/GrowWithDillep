"""Flask application factory: one Blueprint per module (modular monolith)."""

import importlib
import logging

from dotenv import load_dotenv
from flask import Flask, jsonify

from .config import INSTANCE_DIR, Config

MODULES = (
    "auth", "account", "catalog", "library", "learning", "cart", "checkout", "cms", "careers",
    "prompts", "reviews", "notifications", "admin", "bootstrap",
)


def create_app(config: type[Config] | None = None) -> Flask:
    load_dotenv()
    if config is None:
        # Re-read the environment after .env is loaded.
        from . import config as config_module
        importlib.reload(config_module)
        config = config_module.Config
    app = Flask(__name__, instance_path=str(INSTANCE_DIR), instance_relative_config=False)
    app.config.from_object(config)
    app.json.sort_keys = False
    logging.basicConfig(level=logging.INFO)
    logging.getLogger("alembic").setLevel(logging.WARNING)

    from .extensions import db, limiter, migrate

    db.init_app(app)
    migrate.init_app(app, db, render_as_batch=True)
    limiter.init_app(app)

    from . import models  # noqa: F401  (register tables)
    from .core import crypto, tokens
    from .core.errors import register_error_handlers

    if not app.config.get("TESTING"):
        local = app.config["APP_ENV"] != "production"
        crypto.load_root_key(app.config["ROOT_KEY_FILE"], create=local)
        tokens.load_signing_key(app.config["JWT_PRIVATE_KEY_FILE"], create=local)

        if not (app.config["GOOGLE_CLIENT_ID"] and app.config["GOOGLE_CLIENT_SECRET"]):
            app.logger.warning("Google sign-in is off: GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET "
                               "are not set in backend/.env (steps: LOGIN.md, Google).")
        from .core import mailer
        with app.app_context():
            if not mailer.is_ready():
                app.logger.warning("Emails are not sent: SMTP_PASSWORD is empty in backend/.env "
                                   "(steps: LOGIN.md, Email).")

    register_error_handlers(app)
    for name in MODULES:
        module = importlib.import_module(f".modules.{name}.routes", __name__)
        app.register_blueprint(module.bp)

    @app.get("/api/v1/health")
    def health():
        db.session.execute(db.text("SELECT 1"))
        return jsonify({"status": "ok"})

    @app.after_request
    def security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("X-Frame-Options", "DENY")
        if response.mimetype == "application/json":
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    from .cli import register_cli

    register_cli(app)
    return app
