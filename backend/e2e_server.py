"""A throw-away API server for the frontend's integration tests (never for real use).

    python e2e_server.py --port 8765 --dir <empty temp folder>

* Its own SQLite file and file storage in `--dir`, seeded with the demo data (`flask seed --demo`),
  fresh keys, fast password hashing, no rate limits, emails kept in memory, mock payments.
* Staff: Anita Rao `admin@demo.in` (owner) and Karan Mehta `coadmin@demo.in` (co-admin), both
  `Admin@1234`; demo learners use `Demo@1234` (the frontend tests' expectations).
* `POST /api/v1/test/reset` drops and re-seeds the database. That route exists only here.
* `--site-url`: where the website runs (browser tests, `frontend/e2e/`). Google sign-in is then on,
  with a pretend Google on this server: `POST /api/v1/test/google {email, name}` picks who signs in.
* Prints `READY <port>` once it is listening, and stops when its parent closes stdin.
"""

import argparse
import os
import sys
import threading
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from flask import jsonify

from app import create_app
from app.config import TestConfig
from app.core import crypto, mailer, passwords, tokens
from app.extensions import db


def add_fake_google(app, site_url: str, port: int) -> None:
    """Plays Google's two parts (the sign-in page and the code exchange); all else is the real code.
    It answers on 127.0.0.1 while the website is on localhost, so the browser treats it as another
    site, exactly like accounts.google.com."""
    from flask import redirect, request

    from app.modules.auth import google

    person = {"email": "", "name": ""}
    codes: dict[str, dict] = {}
    app.config.update(GOOGLE_CLIENT_ID="fake", GOOGLE_CLIENT_SECRET="fake",
                      GOOGLE_REDIRECT_URI=f"{site_url}/api/v1/auth/google/callback")
    google.AUTH_URL = f"http://127.0.0.1:{port}/api/v1/test/google/sign-in"
    google.exchange_code = lambda code, _verifier, _nonce: codes.pop(code)

    @app.post("/api/v1/test/google")
    def choose_person():
        person.update(request.get_json())
        return jsonify({"ok": True})

    @app.get("/api/v1/test/google/sign-in")
    def sign_in():
        code = os.urandom(8).hex()
        codes[code] = {**person, "sub": f"google-{person['email']}", "email_verified": True}
        return redirect(f"{request.args['redirect_uri']}?state={request.args['state']}&code={code}")


def build(folder: Path, site_url: str | None = None, port: int = 0):
    class E2EConfig(TestConfig):
        SQLALCHEMY_DATABASE_URI = f"sqlite:///{(folder / 'e2e.db').as_posix()}"
        STORAGE_DIR = str(folder / "storage")
        SITE_URL = site_url or "http://localhost:3000"
        PAYMENT_PROVIDER = "mock"
        SEED_ADMIN_NAME = "Anita Rao"
        SEED_ADMIN_EMAIL = "admin@demo.in"
        SEED_ADMIN_PASSWORD = "Admin@1234"
        SEED_COADMINS = [("Karan Mehta", "coadmin@demo.in", "Admin@1234")]

    passwords.use_fast_hashing()
    crypto.use_root_key(os.urandom(32))
    tokens.use_signing_key(Ed25519PrivateKey.generate())
    app = create_app(E2EConfig)
    app.instance_path = str(folder)
    if site_url:
        add_fake_google(app, site_url, port)
    lock = threading.Lock()

    def reseed() -> None:
        from app.seed.loader import run

        with lock:
            db.session.remove()
            db.drop_all()
            db.create_all()
            run(demo=True)
            mailer.SENT.clear()

    @app.post("/api/v1/test/reset")
    def reset():
        reseed()
        return jsonify({"ok": True})

    with app.app_context():
        reseed()
    return app


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--dir", type=Path, required=True)
    parser.add_argument("--site-url")
    args = parser.parse_args()
    args.dir.mkdir(parents=True, exist_ok=True)
    app = build(args.dir, args.site_url, args.port)

    from waitress import create_server

    server = create_server(app, host="127.0.0.1", port=args.port, threads=8)
    print(f"READY {server.effective_port}", flush=True)

    def stop_when_parent_exits():
        sys.stdin.read()
        os._exit(0)

    threading.Thread(target=stop_when_parent_exits, daemon=True).start()
    server.run()


if __name__ == "__main__":
    main()
