# Backend (Python Flask)

The API for the learning platform. Design: [BACKEND_ARCHITECTURE.md](../BACKEND_ARCHITECTURE.md). Login rules:
[LOGIN.md](../LOGIN.md). Endpoint reference, one file per module: [docs/api](docs/api/README.md).

## Run it locally (Windows, macOS, Linux)

Needs Python 3.12. No Docker, PostgreSQL or Redis needed locally: the database is a SQLite file and rate limits
are kept in memory.

```bash
cd backend
py -3.12 -m venv .venv                # macOS/Linux: python3.12 -m venv .venv
.venv/Scripts/pip install -r requirements.txt   # macOS/Linux: .venv/bin/pip
cp .env.example .env                  # then fill in SEED_ADMIN_* and SEED_COADMIN_*

set FLASK_APP=wsgi.py                 # PowerShell: $env:FLASK_APP="wsgi.py"; bash: export FLASK_APP=wsgi.py
.venv/Scripts/flask db upgrade        # create the tables
.venv/Scripts/flask seed --demo       # staff from .env + site content + sample courses and learners
.venv/Scripts/flask run --port 8000   # or: .venv/Scripts/waitress-serve --port=8000 wsgi:app
```

Then start the frontend (`cd frontend && npm run dev`); Vite forwards `/api` to `http://localhost:8000`.
Open http://localhost:5173.

- **Staff logins** come from `.env` (`SEED_ADMIN_*`, `SEED_COADMIN_n_*`). Demo learners (with `--demo`):
  `student@demo.in` / `Demo@1234` (has courses), `member@demo.in` / `Demo@1234` (no purchases).
- **After updating the code** run `flask db upgrade` again (stop the server and copy `instance/app.db` first).
- **Google sign-in** needs your own OAuth client: steps in [LOGIN.md §4.1](../LOGIN.md). `flask check-google` tells
  you what is missing or refused.
- **Payments** are mocked locally (`PAYMENT_PROVIDER=mock`): no money moves, and the checkout's test switch
  declines a payment.
- **Emails** (verification, password reset, renewal reminders): with `EMAIL_PROVIDER=console` they are written to
  `instance/outbox/`; with `smtp` they are sent (Gmail setup: [LOGIN.md §5.1](../LOGIN.md), test: `flask check-email`).
  A message the mail server refuses is logged and, outside production, also written to the outbox.
- **Keys:** the encryption root key and the JWT signing key are created in `instance/` on first run. Back them
  up: without `instance/root.key` the encrypted personal data cannot be read.
- `flask seed` without `--demo` creates only what a real site needs (staff, settings, homepage, legal pages,
  prompts, exam calendar, WELCOME20). Never run `--demo` on the production database.

## Tests

```bash
.venv/Scripts/python -m pytest -q
```

Each test gets a fresh in-memory database with the demo data and calls the real HTTP endpoints (auth, encryption
at rest, sessions and refresh-token reuse, checkout and coupons, refunds, admin rules, site rules, reviews,
exams, prompts, messages, uploads, invite rewards).

### Test API for the frontend tests

`e2e_server.py` runs a throw-away copy of the API for `npm test` in `frontend/`: a SQLite file in a temporary
folder, mock payments, fast password hashing and demo accounts (`admin@demo.in` and `coadmin@demo.in` with
`Admin@1234`; `student@demo.in` and `member@demo.in` with `Demo@1234`). It prints `READY <port>`, offers
`POST /api/v1/test/reset` (back to the demo data) and stops when its input closes. The frontend's test setup starts
one per test worker and the browser tests (`npm run test:e2e`) start their own, with a pretend Google
(`--site-url`); you do not run it yourself. It is never part of the deployed app.

## Layout

```
backend/
├── wsgi.py                 entry point (gunicorn / waitress)
├── app/
│   ├── __init__.py         create_app(): one Blueprint per module
│   ├── config.py           settings from environment variables (or *_FILE secrets)
│   ├── core/               security and shared pieces: auth guards, access rule, AES-GCM field
│   │                       encryption, Argon2id, Ed25519 JWT, errors, storage, mail, payments, audit
│   ├── models/             SQLAlchemy tables (portable: SQLite locally, PostgreSQL in production)
│   ├── services/           logic shared by modules (catalogue lookups, granting access, offers)
│   ├── modules/<name>/     routes.py (+ rules.py, service.py, schemas.py) per module
│   ├── serializers.py      rows → the frontend's JSON shapes
│   └── seed/               `flask seed` and the content JSON it loads
├── migrations/             Alembic (Flask-Migrate) migrations
├── tests/                  pytest
└── docs/api/               one .md per module
```

## Database changes

Edit `app/models/*`, then:

```bash
.venv/Scripts/flask db migrate -m "what changed"   # review the generated file in migrations/versions
.venv/Scripts/flask db upgrade
```

## Production (see BACKEND_ARCHITECTURE §14)

- `DATABASE_URL=postgresql+psycopg://…` (managed PostgreSQL 17), `REDIS_URL=redis://…` for rate limits.
- `APP_ENV=production`, `COOKIE_SECURE=true`, a long random `SECRET_KEY`, `PASSWORD_PEPPER`, and the key files
  (`ROOT_KEY_FILE`, `JWT_PRIVATE_KEY_FILE`) mounted as secrets; in production they are **not** created
  automatically.
- `STAFF_2FA_REQUIRED=true` once the admins have set up their authenticator app.
- Google sign-in: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI=https://<domain>/api/v1/auth/google/callback`.
- Payments: `PAYMENT_PROVIDER=razorpay` with the key id, key secret and webhook secret; point the Razorpay webhook
  to `/api/v1/checkout/webhooks/razorpay`.
- Email: `EMAIL_PROVIDER=smtp` with the SMTP settings.
- Run: `gunicorn -w 4 -k gthread --threads 8 -b 0.0.0.0:8000 wsgi:app` behind Caddy/Cloudflare.

## Not built yet (planned in BACKEND_ARCHITECTURE)

- Background workers (Celery): reminder emails and uploads run inside the request for now.
- Video transcoding to encrypted HLS and documents to page images: paid files are streamed inline as uploaded.
- S3 / Cloudflare R2 storage: files are kept in `STORAGE_DIR` (same interface, `app/core/storage.py`).
- Cloudflare Turnstile after failed logins: the API locks the account after 10 failures instead.
