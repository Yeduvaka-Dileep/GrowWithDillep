"""Flask application factory: one Blueprint per module (modular monolith)."""

import importlib
import logging

from dotenv import load_dotenv
from flask import Flask, jsonify

from .config import INSTANCE_DIR, Config

MODULES = (
    "auth", "account", "catalog", "library", "learning", "cart", "checkout", "cms", "careers",
    "blog", "jobs", "prompts", "reviews", "notifications", "admin", "bootstrap",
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

    @app.get("/robots.txt")
    def robots_txt():
        from flask import Response
        site = app.config["SITE_URL"].rstrip("/")
        body = (
            "User-agent: *\n"
            "Allow: /\n"
            "Disallow: /admin/\n"
            "Disallow: /api/\n"
            "Disallow: /checkout\n"
            "Disallow: /account\n"
            f"Sitemap: {site}/sitemap.xml\n"
        )
        return Response(body, mimetype="text/plain", headers={"Cache-Control": "public, max-age=3600"})

    @app.get("/sitemap.xml")
    def sitemap_xml():
        from xml.sax.saxutils import escape
        from flask import Response
        from .core.clock import iso
        from .models import BlogPost, Course, JobPosting, LegalPage

        site = app.config["SITE_URL"].rstrip("/")
        urls: list[tuple[str, str | None, str, str]] = [
            (f"{site}/", None, "daily", "1.0"),
            (f"{site}/courses", None, "daily", "0.9"),
            (f"{site}/jobs", None, "daily", "0.9"),
            (f"{site}/blog", None, "daily", "0.9"),
            (f"{site}/free-resources", None, "weekly", "0.8"),
            (f"{site}/exams", None, "weekly", "0.8"),
            (f"{site}/prompts", None, "weekly", "0.8"),
        ]
        for c in Course.query.filter_by(status="published").all():
            if c.visibility != "hidden":
                urls.append((f"{site}/courses/{c.slug}", None, "weekly", "0.8"))
        for p in BlogPost.query.filter_by(status="published").all():
            urls.append((f"{site}/blog/{p.slug}", iso(p.updated_at), "weekly", "0.8"))
        for j in JobPosting.query.filter_by(status="published").all():
            urls.append((f"{site}/jobs/{j.slug}", iso(j.updated_at), "daily", "0.8"))
        for lp in LegalPage.query.all():
            urls.append((f"{site}/legal/{lp.slug}", iso(lp.updated_at), "monthly", "0.3"))

        items = []
        for loc, lastmod, freq, prio in urls:
            mod_tag = f"<lastmod>{escape(lastmod)}</lastmod>" if lastmod else ""
            items.append(
                f"<url><loc>{escape(loc)}</loc>{mod_tag}"
                f"<changefreq>{freq}</changefreq><priority>{prio}</priority></url>"
            )
        xml = (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            + "\n".join(items)
            + "\n</urlset>\n"
        )
        return Response(xml, mimetype="application/xml", headers={"Cache-Control": "public, max-age=600"})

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
