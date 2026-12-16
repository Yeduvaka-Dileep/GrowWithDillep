# Backend Architecture — Python Flask

|                       |                                                                                                                                                           |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Document**          | Backend architecture and design (planning, before backend code)                                                                                           |
| **Version**           | 1.0 — draft for review                                                                                                                                    |
| **Date**              | 11 December 2026                                                                                                                                          |
| **Scope**             | API, workers, database, storage, authentication (incl. Google), encryption, hosting, scaling, operations                                                  |
| **Stack**             | Python 3.13 · Flask 3.1 · Gunicorn · SQLAlchemy 2 · Alembic (Flask-Migrate) · Pydantic 2 · Celery 5 · PostgreSQL 17 · Redis 7 · S3-compatible storage     |
| **Supersedes**        | The backend parts of [ARCHITECTURE.md](ARCHITECTURE.md) that name FastAPI. Everything else there (access model, content protection, flows) still applies. |
| **Frontend contract** | The UI is frozen. Each `frontend/src/features/*/FEATURE.md` has a "Switching to the real API" section; this backend implements those endpoints.           |

> Diagrams are **Mermaid**. They render on GitHub and in VS Code with the "Markdown Preview Mermaid Support" extension.

---

## Contents

1. [Core goal and what the backend must guarantee](#1-core-goal-and-what-the-backend-must-guarantee)
2. [Key decisions at a glance](#2-key-decisions-at-a-glance)
3. [System context and containers](#3-system-context-and-containers)
4. [Choosing the database](#4-choosing-the-database)
5. [Flask application design](#5-flask-application-design)
6. [Authentication: email + password and Google](#6-authentication-email--password-and-google)
7. [Authorisation: roles and permissions](#7-authorisation-roles-and-permissions)
8. [Encryption and user-data protection](#8-encryption-and-user-data-protection)
9. [Data model](#9-data-model)
10. [API surface](#10-api-surface)
11. [Key flows](#11-key-flows)
12. [Background jobs](#12-background-jobs)
13. [Performance and launch capacity (2,000+ visits)](#13-performance-and-launch-capacity-2000-visits)
14. [Hosting and deployment](#14-hosting-and-deployment)
15. [Migration and portability](#15-migration-and-portability)
16. [Security hardening checklist](#16-security-hardening-checklist)
17. [Observability, backups and disaster recovery](#17-observability-backups-and-disaster-recovery)
18. [Repository layout and configuration](#18-repository-layout-and-configuration)
19. [Testing strategy](#19-testing-strategy)
20. [Delivery plan](#20-delivery-plan)
21. [Open decisions](#21-open-decisions)

---

## 1. Core goal and what the backend must guarantee

> **A content platform where the admin controls everything (courses, free resources, prompts, exam calendar, the
> whole site) and sells logged-in learners _time-limited, view-only_ access to paid courses, while free resources can
> be downloaded and printed.**

The frontend already implements every rule against mock data. The backend's job is to make those rules **true on the
server**, where the browser cannot cheat.

| #   | The backend must guarantee                                                                               | Where                  |
| --- | -------------------------------------------------------------------------------------------------------- | ---------------------- |
| 1   | Only signed-in users can act. Visitors can read public pages only.                                       | §6, §7                 |
| 2   | Sign-up and login with **email + password** or **Google**, in one or two clicks                          | §6                     |
| 3   | Every admin action is checked against a **permission**, not a role name, and written to the audit log    | §7                     |
| 4   | Prices are read from the database; access is granted **only** after a verified payment or an admin grant | §11.2                  |
| 5   | Access expires at the exact second `expires_at` passes (checked live, never by a late job)               | §11.3                  |
| 6   | Paid files never leave private storage as originals; free resource files can be downloaded               | §11.4, ARCHITECTURE §7 |
| 7   | User data is encrypted in transit, at rest and, for personal fields, **at field level**                  | §8                     |
| 8   | The launch spike (2,000+ visits, design target 10× that) is served with p95 < 300 ms                     | §13                    |
| 9   | The whole system moves to another host with a config change and a data copy, no code changes             | §14, §15               |

---

## 2. Key decisions at a glance

| Topic                | Decision                                                                                                         | Why (short)                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Web framework        | **Flask 3.1**, app factory + one **Blueprint per module**                                                        | Requested; mature, simple, huge ecosystem                                                   |
| Validation & docs    | **Pydantic 2** schemas + **flask-openapi3** → OpenAPI 3.1 at `/api/v1/docs`                                      | Typed requests/responses; frontend types generated from OpenAPI so they never drift         |
| App server           | **Gunicorn** (`gthread` workers) behind **Caddy**                                                                | Production-grade WSGI, threads for I/O waits, automatic HTTPS at the proxy                  |
| Database             | **PostgreSQL 17**                                                                                                | ACID payments, constraints, JSONB for site settings, full-text search, runs everywhere (§4) |
| ORM & migrations     | **SQLAlchemy 2** + **Alembic** (via Flask-Migrate)                                                               | Portable SQL, versioned schema; `flask db upgrade` builds the schema on any host            |
| Connection pooling   | **PgBouncer** (transaction mode)                                                                                 | Many Gunicorn threads share a few database connections                                      |
| Cache, queue, limits | **Redis 7**                                                                                                      | Celery broker, response cache, rate limits, playback sessions, OAuth state                  |
| Background work      | **Celery 5** worker + **Celery beat**                                                                            | Video/PDF processing, emails, expiry reminders, reconciliation                              |
| File storage         | **S3 API** (MinIO locally, **Cloudflare R2** in production)                                                      | Same code everywhere; R2 has no egress fees (video)                                         |
| Google login         | **OpenID Connect**, Authorization Code + **PKCE**, server side, with **Authlib**                                 | The secure, standard flow; ID token verified on the server                                  |
| Passwords            | **Argon2id** (`argon2-cffi`)                                                                                     | Current OWASP first choice; memory-hard                                                     |
| Tokens               | Access **JWT (EdDSA / Ed25519), 15 min**, in memory; refresh token **opaque, 256-bit, rotated**, httpOnly cookie | Short blast radius, theft detection on reuse; matches the frontend `AuthBootstrap`          |
| Field encryption     | **AES-256-GCM** envelope encryption (`cryptography`), versioned keys, **HMAC-SHA256 blind indexes** for lookups  | Personal data unreadable in a stolen database or backup (§8)                                |
| Payments             | **Razorpay** (gateway adapter interface; Cashfree later)                                                         | Card data never touches us (PCI SAQ-A)                                                      |
| Edge                 | **Cloudflare** (DNS, CDN, WAF, DDoS, bot protection)                                                             | Absorbs the launch spike; caches public pages and media close to Indian users               |
| Packaging            | **Docker** images, **Docker Compose** locally and on the first server                                            | Identical everywhere; moves to any cloud                                                    |

---

## 3. System context and containers

### 3.1 System context

```mermaid
flowchart TB
    learner["👥 Visitor / Learner<br/>phone · tablet · laptop"]
    staff["👤 Admin / Co-admin / staff"]

    subgraph platform["Content Platform"]
        sys["React SPA + Flask API + workers"]
    end

    google["🔑 Google Identity<br/>OpenID Connect"]
    razor["💳 Razorpay<br/>orders · payments · refunds · webhooks"]
    mail["✉️ Email<br/>Mailpit locally · Amazon SES / Resend in prod"]
    cf["🌐 Cloudflare<br/>DNS · CDN · WAF · DDoS"]
    r2[("🗄️ Cloudflare R2<br/>media storage")]

    learner -->|HTTPS| cf
    staff -->|HTTPS| cf
    cf --> sys
    learner <-->|Sign in with Google| google
    sys <-->|verify ID token · JWKS| google
    sys <-->|create order · verify · refund| razor
    razor -->|signed webhooks| sys
    sys --> mail
    sys --> r2
    cf -->|cached public media · signed segments| r2
```

### 3.2 Containers

```mermaid
flowchart TB
    subgraph browser["Browser"]
        spa["React 19 SPA<br/>public site · account · player · admin"]
    end

    subgraph edge["Edge"]
        cfl["Cloudflare<br/>TLS · WAF · cache · rate limit"]
        caddy["Caddy<br/>HTTPS origin · security headers<br/>/ → SPA files · /api → Gunicorn"]
    end

    subgraph app["Application (stateless, scale by copies)"]
        api1["Flask API #1<br/>Gunicorn gthread"]
        api2["Flask API #2<br/>Gunicorn gthread"]
        worker["Celery worker<br/>ffmpeg · PyMuPDF · emails"]
        beat["Celery beat<br/>schedules"]
    end

    subgraph data["Data"]
        pgb["PgBouncer"]
        pg[("PostgreSQL 17<br/>+ WAL archiving")]
        redis[("Redis 7<br/>cache · broker · limits · sessions")]
        s3[("S3 / R2<br/>public · private-originals · protected-delivery")]
    end

    spa --> cfl --> caddy
    caddy --> api1 & api2
    api1 & api2 --> pgb --> pg
    api1 & api2 --> redis
    api1 & api2 -->|presign| s3
    spa -->|presigned PUT upload · signed GET| s3
    beat --> redis --> worker
    worker --> pgb
    worker --> s3
```

**Same origin.** The SPA and the API are served from **one domain** (`https://example.in` and `https://example.in/api`).
That keeps the refresh cookie `SameSite=Strict`, removes CORS from the hot path and halves TLS handshakes.

---

## 4. Choosing the database

### 4.1 Requirements the database must meet

| Requirement (from the frontend rules)                                                | Needs                                                                  |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Payment → order → entitlement must succeed or fail together                          | **ACID transactions**                                                  |
| "Access until" checked on every request; unique coupon codes; one review per learner | **Constraints, indexes, `CHECK`, `UNIQUE`**                            |
| Admin-edited homepage sections, menu, footer, popup, SEO, theme (nested, versioned)  | **JSON documents**                                                     |
| Search for courses, free resources, prompts, exams                                   | **Full-text search**                                                   |
| Revenue, renewals, abandoned carts, exports                                          | **SQL aggregation**                                                    |
| "Easily migratable", "easily hosted"                                                 | Open source, standard, **managed on every cloud**, simple dump/restore |

### 4.2 Options compared

| Criterion                     |                   **PostgreSQL 17** ✅                    |     MySQL 8      |       MongoDB       |       SQLite       |
| ----------------------------- | :-------------------------------------------------------: | :--------------: | :-----------------: | :----------------: |
| ACID multi-table transactions |                            ✅                             |        ✅        |    ✅ (heavier)     |         ✅         |
| Rich constraints / `CHECK`    |                            ✅                             |        ✅        |         ⚠️          |         ✅         |
| JSON documents with indexes   |                       ✅ **JSONB**                        | ⚠️ JSON (weaker) |         ✅          |         ⚠️         |
| Full-text search built in     |                            ✅                             |        ⚠️        |         ✅          |         ⚠️         |
| Concurrent writers at launch  |                            ✅                             |        ✅        |         ✅          | ❌ (single writer) |
| Managed offerings             | RDS, Cloud SQL, Azure, DO, Neon, Supabase, Aiven, Crunchy |       most       |        Atlas        |         —          |
| Move between hosts            |       `pg_dump` / `pg_restore`, logical replication       |   `mysqldump`    |     `mongodump`     |     copy file      |
| Fit with SQLAlchemy + Alembic |                         Excellent                         |       Good       | ❌ (not an ORM fit) |  Good (dev only)   |

**Decision: PostgreSQL 17.** Relational data (users, orders, entitlements) dominates, JSONB covers the CMS, and it
is the most portable serious database: every host and cloud offers it managed, and moving it is one dump/restore or a
zero-downtime logical replication.

### 4.3 Portability rules (keep the database migratable)

1. **Only Alembic changes the schema.** No manual `ALTER TABLE` on any server.
2. **Standard features only**: tables, indexes, JSONB, `citext`, `pg_trgm`, full-text search. No vendor-only
   extensions, so it runs on RDS, Cloud SQL, Neon, DigitalOcean or a plain VPS.
3. **Encryption happens in the application** (§8), not with `pgcrypto` keys inside the database, so a database
   dump is useless without the app's keys, and changing provider does not change encryption.
4. UUIDv7 primary keys (time-ordered, no sequence coordination), `timestamptz` in UTC, money as **integer paise**.

---

## 5. Flask application design

### 5.1 Modular monolith

One Flask app, **one Blueprint per business module**. Each module owns its tables and exposes a `service` that other
modules call. No module queries another module's tables. This keeps the code easy to split later if it is ever
needed.

```mermaid
flowchart LR
    subgraph flaskapp["Flask app (create_app)"]
        auth["auth<br/>register · login · Google · refresh · sessions"]
        account["account<br/>profile · goals · referrals · devices"]
        catalog["catalog<br/>courses · free resources · categories · plans"]
        media["media<br/>uploads · processing · storage"]
        access["access ⭐<br/>entitlements · can_access()"]
        learning["learning<br/>player · protected delivery · downloads · progress"]
        cart["cart<br/>cart · wishlist"]
        checkout["checkout<br/>offers · orders · payments · refunds"]
        payments["payments<br/>Razorpay adapter · webhooks"]
        cms["cms<br/>site config · homepage · legal pages"]
        prompts["prompts<br/>Prompt studio"]
        careers["careers<br/>exam calendar · reminders"]
        reviews["reviews<br/>ratings · moderation"]
        notify["notifications<br/>bell · broadcasts · email"]
        admin["admin<br/>users · team · bulk · renewals · reports · exports"]
        audit["audit<br/>activity log"]
    end

    checkout --> payments
    payments -->|paid / refunded| access
    learning --> access
    catalog --> media
    prompts --> media
    access --> notify
    checkout --> notify
    careers --> notify
    admin --> access & checkout & account
    auth --> account
    catalog & prompts & cms & admin & access --> audit
```

### 5.2 Layers inside every module

```
modules/<name>/
├── routes.py       ← Blueprint: HTTP only (parse with Pydantic, call service, return schema)
├── schemas.py      ← Pydantic request/response models (→ OpenAPI → TypeScript)
├── service.py      ← business rules, transactions, permission checks, audit
├── repository.py   ← SQLAlchemy queries (always filtered by user for /me endpoints)
├── models.py       ← SQLAlchemy tables
├── rules.py        ← pure functions mirrored from the frontend (e.g. evaluate_coupon, renewal_end)
└── tasks.py        ← Celery tasks owned by the module (optional)
```

**Pure rules are ported 1:1 from the frontend** (they are already tested there): `computeAccess` → `can_access`,
`evaluateCoupon` → `evaluate_coupon`, renewal end date, `lessonPolicy`, `siteRules`, `buildNotifications`,
referral claim rules, upload `classifyFile` and blocked extensions. The same test cases are rewritten in pytest.

### 5.3 Request lifecycle

```mermaid
flowchart LR
    req(["HTTPS request"]) --> cf["Cloudflare<br/>WAF · bot score · cache"]
    cf --> cad["Caddy<br/>TLS · headers · body limit"]
    cad --> gun["Gunicorn thread"]
    gun --> rid["before_request<br/>request id · real IP"]
    rid --> lim["Flask-Limiter<br/>per IP + per user"]
    lim --> authn["Authenticate<br/>verify JWT (Ed25519)"]
    authn --> authz["@require_permission<br/>or @require_user"]
    authz --> val["Pydantic validation"]
    val --> svc["service<br/>transaction · can_access · audit"]
    svc --> db[("PostgreSQL")]
    svc --> rds[("Redis")]
    svc --> resp["Response schema<br/>ETag · Cache-Control"]
    resp --> log["after_request<br/>JSON log · metrics"]
```

### 5.4 Cross-cutting pieces

| Concern          | Implementation                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| Configuration    | `pydantic-settings` reads every value from environment variables (§18.2); fails fast if one is missing |
| Database session | One SQLAlchemy session per request, committed by the service, removed in `teardown_appcontext`         |
| Errors           | One handler returns **RFC 9457 Problem Details** (`type`, `title`, `detail`, `errors[]` per field)     |
| Rate limiting    | **Flask-Limiter** with Redis storage; stricter limits on login, sign-up, OTP, password reset, checkout |
| Caching          | **Flask-Caching** (Redis) for public reads; `ETag` + `Cache-Control: s-maxage` for Cloudflare          |
| Idempotency      | `Idempotency-Key` header on checkout and refunds (stored 24 h in Redis)                                |
| Logging          | `structlog` JSON logs with request id, user id (never email/phone), latency, status                    |
| Errors to humans | **Sentry** (backend + frontend), personal data scrubbed                                                |
| Health           | `/healthz` (process up) and `/readyz` (database + Redis reachable)                                     |

---

## 6. Authentication: email + password and Google

### 6.1 Goals

- **One click with Google** for most learners; email + password stays available.
- The frontend session model does not change: `POST /auth/login` (or the Google callback) → `{ user, accessToken }`,
  access token in memory only, refresh token in an **httpOnly** cookie, `AuthBootstrap` calls `/auth/refresh` on start.
- New Google users still finish **step 2 (`/welcome`)**: mobile number and goals (Google does not provide them).

### 6.2 Sign in with Google (OpenID Connect, Authorization Code + PKCE)

```mermaid
sequenceDiagram
    autonumber
    actor L as Learner
    participant SPA as React SPA
    participant API as Flask API
    participant R as Redis
    participant G as Google

    L->>SPA: "Continue with Google"
    SPA->>API: GET /api/v1/auth/google/start?next=/courses
    API->>API: create state, nonce, PKCE code_verifier
    API->>R: save {state → verifier, nonce, next} (10 min, one use)
    API-->>L: 302 to accounts.google.com (scope openid email profile, code_challenge S256)
    L->>G: choose account, consent
    G-->>L: 302 /api/v1/auth/google/callback?code&state
    L->>API: GET callback
    API->>R: take state (delete) → verifier, nonce, next
    API->>G: POST token endpoint (code + code_verifier + client secret)
    G-->>API: id_token (+ access token, discarded)
    API->>API: verify id_token: signature (Google JWKS), iss, aud, exp, nonce, email_verified = true
    API->>API: find user by (provider = google, sub) → else link or create (§6.3)
    API->>API: create session, refresh token (rotating), audit "login.google"
    API-->>L: 302 to /auth/complete?next=/courses + Set-Cookie refresh (httpOnly, Secure, SameSite=Strict)
    SPA->>API: POST /api/v1/auth/refresh
    API-->>SPA: { user, accessToken } → needs onboarding? → /welcome
```

**Why server side (and not only the Google button token in the browser):** the client secret, PKCE verifier and
token exchange stay on the server; the browser never holds a Google token; the same session and refresh rules apply
to every login method. (Google One Tap can be added later; it ends in the same `verify id_token` step.)

### 6.3 Account linking rules (prevents account takeover)

| Situation at callback                                                        | Action                                                                                                                                          |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| An identity `(google, sub)` exists                                           | Log in that user                                                                                                                                |
| No identity; a user with this email exists **and its email is verified**     | Link Google to it, log in, email "Google sign-in was added to your account"                                                                     |
| No identity; a user with this email exists but its email is **not verified** | **Do not link.** Ask them to log in with the password once (or reset it); then linking is offered. Stops "pre-hijacking" with a squatted email. |
| No identity, no user                                                         | Create user (email verified by Google, no password), `needs_onboarding = true` → `/welcome`                                                     |
| Account is **restricted**                                                    | Refuse with the same message as password login ("This account has been restricted by the admin…")                                               |
| Staff account (has an admin role)                                            | Allowed, but staff must also pass **TOTP 2FA** (§7.3)                                                                                           |

Users identified by Google's stable `sub`, never by email alone (emails can change). A user may have a password,
Google, or both; removing the last login method is refused.

### 6.4 Email + password

- **Sign-up:** name, email, mobile (`+91` normalised), password (≥ 8, lower, upper, digit: the frontend rule), terms
  accepted, optional `ref` code. Disposable-email domains refused. Verification email with a one-use, 24-hour token.
- **Login:** same error for wrong email and wrong password; restriction checked **after** the password is correct;
  per-account and per-IP throttling; Cloudflare Turnstile after 3 failures.
- **Password reset:** one-use token (hashed in the database), 1 hour; resetting revokes every session.
- **Hashing:** Argon2id, `memory = 64 MiB, time = 3, parallelism = 4` (tuned to ~250 ms on the server), salt per
  password, optional **pepper** (HMAC key from the secret store). Hashes are rehashed transparently when parameters
  are raised.

### 6.5 Tokens and sessions

```mermaid
flowchart LR
    login["Login<br/>password or Google"] --> sess["sessions row<br/>device · ip_hash · created · last_seen"]
    sess --> at["Access token<br/>JWT Ed25519 · 15 min<br/>sub · sid · perms · ver"]
    sess --> rt["Refresh token<br/>256-bit random · 30 days<br/>stored as SHA-256 hash"]
    at -->|Authorization: Bearer| api["API requests"]
    rt -->|httpOnly cookie, path /api/v1/auth| refresh["POST /auth/refresh"]
    refresh -->|rotate: old marked used| rt
    refresh -->|reuse of a used token| kill["🚨 revoke the whole session family<br/>+ email the user"]
```

| Token                | Format                                 | Lifetime         | Stored where (client)                                           | Stored where (server)                                        |
| -------------------- | -------------------------------------- | ---------------- | --------------------------------------------------------------- | ------------------------------------------------------------ |
| Access               | JWT, **EdDSA (Ed25519)**, `kid` header | 15 min           | JavaScript memory only                                          | Not stored; `sid` checked against a Redis denylist on logout |
| Refresh              | Opaque, 32 random bytes                | 30 days, sliding | `__Host-rt` cookie: `HttpOnly; Secure; SameSite=Strict; Path=/` | `sessions.refresh_hash` (SHA-256), rotated every use         |
| Email verify / reset | Opaque, 32 bytes                       | 24 h / 1 h       | Link in email                                                   | SHA-256 hash, one use                                        |
| OAuth state          | Random                                 | 10 min           | URL                                                             | Redis, deleted on use                                        |

- **Device limit:** at most **2 active sessions** per learner (admin-configurable); a third login asks which device
  to sign out. "Signed-in devices" page = `GET/DELETE /me/sessions`.
- **Permission changes** bump `users.token_version`; older access tokens are refused within 15 minutes at the latest
  (immediately for staff: their tokens are checked against Redis on every request).
- **Key rotation:** JWT signing keys have a `kid`; two keys are valid during rotation.

---

## 7. Authorisation: roles and permissions

### 7.1 Model

Roles are bundles of permissions, exactly as in the frontend (`ROLE_PERMISSIONS`). The API checks **permissions**,
never role names.

| Permission                          | Owner (admin) | Co-admin | Editor | Support | Finance |
| ----------------------------------- | :-----------: | :------: | :----: | :-----: | :-----: |
| `content.view`                      |      ✅       |    ✅    |   ✅   |   ✅    |         |
| `content.write`                     |      ✅       |    ✅    |   ✅   |         |         |
| `resources.manage` (free resources) |      ✅       |    ✅    |        |         |         |
| `site.write`                        |      ✅       |    ✅    |   ✅   |         |         |
| `products.write` (offers)           |      ✅       |          |        |         |   ✅    |
| `access.grant`                      |      ✅       |    ✅    |        |   ✅    |         |
| `users.view`                        |      ✅       |    ✅    |        |   ✅    |   ✅    |
| `users.manage` (restrict)           |      ✅       |          |        |         |         |
| `orders.view`                       |      ✅       |    ✅    |        |   ✅    |   ✅    |
| `orders.refund`                     |      ✅       |          |        |         |   ✅    |
| `reports.export` (Excel)            |      ✅       |    ✅    |        |         |         |
| `admins.manage`                     |      ✅       |          |        |         |         |

### 7.2 Enforcement

```python
@bp.post("/admin/free-resources")
@require_permission("content.write", "resources.manage")
def create_free_resource(body: CourseDraft):
    course = catalog_service.save_course(body, actor=current_user())  # also audits
    return CourseOut.model_validate(course), 201
```

- Decorators guard routes; **services re-check** (defence in depth), e.g. `save_course` refuses a free course
  without `resources.manage`, as the frontend command does.
- `/admin/*` returns **404** to non-staff (the admin area is not advertised).
- The last owner cannot be removed or demoted.
- Every admin write goes to `audit_log` (who, role, action, target ids, summary, before/after JSON, IP hash, time).

### 7.3 Staff hardening

Staff (any admin role) must enable **TOTP 2FA** (RFC 6238, `pyotp`) at first login, with 10 one-use recovery codes
(hashed). Staff sessions last 12 hours instead of 30 days. Optional allow-list of countries/IPs for `/admin`.

---

## 8. Encryption and user-data protection

### 8.1 Principles

1. **Use vetted primitives only**: `cryptography` (AES-GCM, HKDF, HMAC, Ed25519) and `argon2-cffi`. No home-made crypto.
2. **Defence in depth**: TLS in transit → encrypted disks and backups → **field-level encryption** of personal data
   → hashing for secrets that never need to be read back.
3. **Keys never live in the database or in Git.** A stolen database dump or backup must reveal nothing personal.
4. **Collect less.** No card data (Razorpay hosted checkout), no Google tokens kept, no raw IPs in logs.

### 8.2 Layers

```mermaid
flowchart TB
    subgraph transit["In transit"]
        t1["Browser ⇄ Cloudflare: TLS 1.3 (1.2 minimum), HSTS preload"]
        t2["Cloudflare ⇄ origin: Full (strict) TLS, Authenticated Origin Pulls"]
        t3["API ⇄ PostgreSQL / Redis / R2: TLS (sslmode=verify-full on managed DBs)"]
    end
    subgraph rest["At rest"]
        r1["Server disks: LUKS / provider volume encryption (AES-256)"]
        r2["R2 / S3: server-side encryption (AES-256)"]
        r3["Backups: encrypted with age (X25519) before upload"]
    end
    subgraph field["Field level (application)"]
        f1["Personal fields: AES-256-GCM, per-field associated data"]
        f2["Lookups: HMAC-SHA256 blind indexes"]
        f3["Secrets: Argon2id (passwords), SHA-256 (tokens)"]
        f4["Video keys: envelope-encrypted with the media KEK"]
    end
    transit --> rest --> field
```

### 8.3 What is protected, and how

| Data                                                  | Protection                                                            | Can we read it back? | Lookup                                                                      |
| ----------------------------------------------------- | --------------------------------------------------------------------- | :------------------: | --------------------------------------------------------------------------- |
| Password                                              | **Argon2id** + pepper                                                 |          No          | —                                                                           |
| Refresh, verify, reset, recovery tokens               | **SHA-256** of 256-bit random values                                  |          No          | By hash                                                                     |
| Email                                                 | **AES-256-GCM**                                                       |         Yes          | `email_bidx` = HMAC(normalised email), **unique**                           |
| Mobile number                                         | **AES-256-GCM**                                                       |         Yes          | `phone_bidx` = HMAC(E.164 number), unique                                   |
| Full name                                             | **AES-256-GCM**                                                       |         Yes          | `name_tokens_bidx[]` = HMAC per lowercase word (admin search by whole word) |
| State, city, qualification, learner type, target exam | **AES-256-GCM** (one encrypted JSON "profile" blob)                   |         Yes          | Goals (`interests`) stay plain: category ids, not personal                  |
| Avatar image                                          | Private bucket, served through short-lived signed URLs                |         Yes          | —                                                                           |
| TOTP secret (staff)                                   | **AES-256-GCM**                                                       |         Yes          | —                                                                           |
| Video AES-128 content keys                            | Envelope-encrypted with the media KEK                                 |         Yes          | —                                                                           |
| IP addresses (sessions, audit)                        | HMAC (keyed hash); raw IP kept 30 days in Redis only for abuse checks |      No (hash)       | By hash                                                                     |
| Order amounts, plan names, course data                | Plain (not personal; needed for reports)                              |         Yes          | Normal SQL                                                                  |
| Card / UPI details                                    | **Never received** (Razorpay hosted checkout)                         |          —           | —                                                                           |

### 8.4 Key hierarchy (envelope encryption)

```mermaid
flowchart TB
    root["🔐 Root key (KEK)<br/>32 bytes · from secret manager / KMS<br/>never in DB, never in Git"]
    root -->|HKDF-SHA256 'pii-enc' v1| k1["PII encryption key v1<br/>AES-256-GCM"]
    root -->|HKDF-SHA256 'pii-index' v1| k2["Blind-index key v1<br/>HMAC-SHA256"]
    root -->|HKDF-SHA256 'media' v1| k3["Media KEK v1<br/>wraps per-video keys"]
    root -->|HKDF-SHA256 'ip-hash'| k4["IP hash key"]
    jwt["🔏 JWT signing keys<br/>Ed25519 · kid · rotated"]
    pep["🧂 Password pepper<br/>HMAC key"]
    bkp["🗝️ Backup key<br/>age X25519 · private half kept offline"]
```

- **Launch:** the root key is a 32-byte random value in the server's secret store (Docker secret file readable only
  by the app user), with an **offline copy** in a password manager held by the owner. **Later:** move it to a cloud
  KMS (AWS KMS, Google Cloud KMS, or HashiCorp Vault) with no code change: only the key loader changes.
- **Separate keys per purpose** (derived with HKDF), so the search index key cannot decrypt, and so on.
- **Versioned ciphertext:** `v1.<nonce 12 B>.<ciphertext+tag>`; the version picks the key. **Rotation:** add `v2`,
  new writes use it, a Celery job re-encrypts old rows in batches, then `v1` is retired.
- **Associated data (AAD)** = `table:column:row_id`, so a ciphertext copied into another row or column fails to
  decrypt.
- **Nonces:** 96-bit random per encryption (safe far beyond our volume).

### 8.5 How it looks in code

```python
class EncryptedText(TypeDecorator):          # SQLAlchemy column type
    impl = LargeBinary
    cache_ok = True
    def process_bind_param(self, value, dialect):      # on write
        return None if value is None else crypto.encrypt(value, aad=current_aad())
    def process_result_value(self, value, dialect):    # on read
        return None if value is None else crypto.decrypt(value, aad=current_aad())

class User(Base):
    email_enc   = mapped_column(EncryptedText)
    email_bidx  = mapped_column(LargeBinary(32), unique=True, index=True)   # HMAC(normalised email)
    phone_enc   = mapped_column(EncryptedText)
    phone_bidx  = mapped_column(LargeBinary(32), unique=True, index=True)
```

```mermaid
sequenceDiagram
    autonumber
    participant S as Service
    participant C as crypto module
    participant DB as PostgreSQL
    S->>C: normalise("Priya@Gmail.com ") → "priya@gmail.com"
    C-->>S: bidx = HMAC(index key, email)
    S->>DB: SELECT … WHERE email_bidx = bidx   (exact lookup, no plaintext)
    S->>C: encrypt(email, aad="users:email:<id>")
    C-->>S: v1.nonce.ciphertext
    S->>DB: INSERT email_enc, email_bidx
```

**Trade-off, accepted on purpose:** encrypted fields cannot be searched with `LIKE`. Admin search therefore matches
**exact email, exact phone, whole name words, order id or payment reference**, which covers support work. Revenue and
other reports use non-personal columns and are unaffected.

### 8.6 Privacy and the law (India DPDP Act 2023)

- Consent captured at sign-up (terms + privacy, version and time stored).
- **Export my data** (`GET /me/export`, JSON) and **Delete my account** (`DELETE /me`): personal fields are erased
  (crypto-shredded) and the user row is anonymised; orders stay for tax records with the name replaced by
  "Deleted user".
- Personal data is never written to logs, Sentry, analytics or URLs. Exports with personal data (admin Excel) are
  audited and limited to `reports.export`.
- Breach response runbook: rotate keys, revoke all sessions (`token_version` bump), notify within the legal window.

---

## 9. Data model

All ids are **UUIDv7**, times are `timestamptz` (UTC; shown in IST), money is **integer paise**. 🔒 = encrypted field.

### 9.1 Identity, account and audit

```mermaid
erDiagram
    USERS ||--o{ USER_IDENTITIES : "signs in with"
    USERS ||--o{ SESSIONS : has
    USERS ||--o| USER_PROFILES : has
    USERS }o--o| ROLES : "staff role"
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    USERS ||--o{ REFERRALS : invites
    USERS ||--o{ AUDIT_LOG : performs

    USERS {
        uuid id PK
        bytea email_enc "🔒"
        bytea email_bidx UK
        bytea phone_enc "🔒"
        bytea phone_bidx UK
        bytea name_enc "🔒"
        text password_hash "argon2id, nullable (Google-only)"
        bool email_verified
        text status "active, blocked"
        text block_reason
        uuid role_id FK "null = learner"
        int token_version
        text referral_code UK
        uuid referred_by FK
        bytea totp_secret_enc "🔒 staff"
        timestamptz created_at
    }
    USER_IDENTITIES {
        uuid id PK
        uuid user_id FK
        text provider "google"
        text subject "Google sub"
        timestamptz linked_at
    }
    SESSIONS {
        uuid id PK
        uuid user_id FK
        bytea refresh_hash UK
        uuid family_id
        text device_label
        bytea ip_hmac
        timestamptz last_seen_at
        timestamptz expires_at
        timestamptz revoked_at
    }
    USER_PROFILES {
        uuid user_id PK
        bytea details_enc "🔒 type, qualification, state, city, target exam"
        text_array interests "category ids"
        text avatar_key
        bool onboarded
    }
    ROLES {
        uuid id PK
        text name "owner, co_admin, editor, support, finance"
    }
    ROLE_PERMISSIONS {
        uuid role_id FK
        text permission
    }
    REFERRALS {
        uuid id PK
        uuid inviter_id FK
        uuid friend_id FK
        uuid reward_coupon_id FK
        timestamptz claimed_at
    }
    AUDIT_LOG {
        uuid id PK
        uuid actor_id FK
        text actor_role
        text action
        text summary
        uuid_array target_ids
        jsonb before_after
        bytea ip_hmac
        timestamptz at
    }
```

### 9.2 Catalogue, content and learning

```mermaid
erDiagram
    CATEGORIES ||--o{ COURSES : classifies
    COURSES ||--o{ MODULES : contains
    MODULES ||--o{ LESSONS : contains
    LESSONS }o--o| MEDIA_ASSETS : uses
    COURSES ||--o| PRODUCTS : "sold as (paid)"
    PRODUCTS ||--o{ PRICES : "plans"
    USERS ||--o{ ENTITLEMENTS : holds
    COURSES ||--o{ ENTITLEMENTS : "unlocked by"
    USERS ||--o{ SAVED_LESSONS : "My downloads"
    USERS ||--o{ PROGRESS : tracks
    LESSONS ||--o{ PROGRESS : on
    USERS ||--o{ REVIEWS : writes
    COURSES ||--o{ REVIEWS : receives

    COURSES {
        uuid id PK
        text slug UK
        text title
        text visibility "public = free resource, paid"
        text status "draft, published, archived"
        text path "materialised path"
        uuid category_id FK
        text level
        jsonb details "subtitle, outcomes, instructor"
        bool is_featured
        tsvector search
        timestamptz published_at
    }
    MODULES {
        uuid id PK
        uuid course_id FK
        text title
        int sort_order
    }
    LESSONS {
        uuid id PK
        uuid module_id FK
        text kind "video, audio, pdf, document, image, article, file"
        text title
        bool is_preview
        int length "minutes or pages"
        text article_body
        uuid media_asset_id FK
        int sort_order
    }
    MEDIA_ASSETS {
        uuid id PK
        text kind
        text original_key "private bucket"
        text delivery_prefix "HLS / page images"
        text status "uploading, processing, ready, failed"
        bigint size_bytes
        text sha256
        bytea content_key_enc "🔒 video key"
    }
    PRODUCTS {
        uuid id PK
        uuid course_id FK
        bool is_active
    }
    PRICES {
        uuid id PK
        uuid product_id FK
        text name
        int amount_paise
        int compare_at_paise
        int validity_days
        timestamptz fixed_ends_at
        bool best_value
    }
    ENTITLEMENTS {
        uuid id PK
        uuid user_id FK
        uuid course_id FK
        text source "purchase, admin_grant"
        uuid order_id FK
        uuid granted_by FK
        timestamptz starts_at
        timestamptz expires_at
        timestamptz revoked_at
    }
    SAVED_LESSONS {
        uuid user_id FK
        uuid lesson_id FK
        timestamptz saved_at
    }
    PROGRESS {
        uuid user_id FK
        uuid lesson_id FK
        int position_sec
        bool completed
    }
    REVIEWS {
        uuid id PK
        uuid user_id FK
        uuid course_id FK
        int rating
        text body
        text status "pending, approved, rejected"
        text reply
    }
```

**Expired is derived, never stored** (same as the frontend): active = `revoked_at IS NULL AND starts_at ≤ now() <
expires_at`.

### 9.3 Commerce, engagement and site

```mermaid
erDiagram
    USERS ||--o{ CART_ITEMS : "cart"
    USERS ||--o{ WISHLIST_ITEMS : "wishlist"
    USERS ||--o{ ORDERS : places
    ORDERS ||--o{ ORDER_ITEMS : contains
    PRICES ||--o{ ORDER_ITEMS : "bought via"
    ORDERS ||--o{ PAYMENTS : "paid by"
    ORDERS ||--o| REFUNDS : "refunded by"
    COUPONS |o--o{ ORDERS : discounts
    COUPONS ||--o{ COUPON_TARGETS : "limited to"
    WEBHOOK_EVENTS }o--|| ORDERS : "about"
    BROADCASTS ||--o{ NOTIFICATION_STATE : "read / cleared"
    USERS ||--o{ NOTIFICATION_STATE : has
    USERS ||--o{ EXAM_REMINDERS : sets
    EXAMS ||--o{ EXAM_REMINDERS : "for"
    PROMPT_CATEGORIES ||--o{ PROMPTS : groups

    ORDERS {
        uuid id PK
        uuid user_id FK
        text status "pending, paid, failed, refunded"
        int subtotal_paise
        int discount_paise
        int total_paise
        text coupon_code
        text gateway
        text gateway_order_id UK
        timestamptz paid_at
    }
    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid price_id FK
        jsonb snapshot "product, plan, amount, access until"
    }
    PAYMENTS {
        uuid id PK
        uuid order_id FK
        text gateway_payment_id UK
        int amount_paise
        text status
    }
    REFUNDS {
        uuid id PK
        uuid order_id FK
        int amount_paise
        text reason
        bool keep_access
        uuid by_id FK
    }
    COUPONS {
        uuid id PK
        text code UK
        text kind "percent, flat"
        int value
        int max_uses
        int per_user_limit
        timestamptz starts_at
        timestamptz ends_at
        uuid owner_user_id "personal reward"
    }
    WEBHOOK_EVENTS {
        text gateway PK
        text event_id PK
        timestamptz processed_at
    }
    EXAMS {
        uuid id PK
        text name
        jsonb dates "apply open, last date, exam"
        uuid_array category_ids
    }
    PROMPTS {
        uuid id PK
        uuid category_id FK
        text title
        text format "text, file, link"
        text body
        text file_key
        bool is_featured
    }
    BROADCASTS {
        uuid id PK
        text title
        text body
        jsonb segment "who, goals, user ids"
        timestamptz send_at
    }
```

**Other tables:** `site_settings` (one JSONB row per section: brand, theme, announcement, menu, footer, SEO, popup,
homepage; every save stored as a new **version** for undo), `legal_pages`, `exam_reminder_sends`, `abandoned_cart_offers`.

### 9.4 Key indexes and constraints

- `entitlements (user_id, course_id, expires_at) WHERE revoked_at IS NULL`: the `can_access` hot path.
- `courses (status, visibility)`, `courses USING GIN (search)`, `prompts USING GIN (search)`.
- `orders (user_id, created_at DESC)`, `orders (status, paid_at)` for revenue.
- `UNIQUE (gateway, gateway_order_id)`, `UNIQUE (gateway, event_id)`: payments processed **once**.
- `UNIQUE (user_id, course_id)` on reviews; `UNIQUE (provider, subject)` on identities.
- `CHECK (expires_at > starts_at)`, `CHECK (amount_paise >= 0)`, `CHECK (rating BETWEEN 1 AND 5)`.

---

## 10. API surface

REST under **`/api/v1`**, JSON, OpenAPI 3.1 at `/api/v1/docs` (staff only in production). Frontend types are
generated with `openapi-typescript`. Lists use **cursor pagination** (`?cursor=&limit=`). Errors are RFC 9457.

| Module            | Endpoints                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Who                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| **auth**          | `POST /auth/register` · `/login` · `/refresh` · `/logout` · `/verify-email` · `/forgot-password` · `/reset-password` · `GET /auth/google/start` · `GET /auth/google/callback` · `POST /auth/2fa/verify`                                                                                                                                                                                                                                                                               | public / cookie          |
| **site**          | `GET /site/config` (ETag) · `GET /site/pages/{slug}`                                                                                                                                                                                                                                                                                                                                                                                                                                  | public, CDN-cached       |
| **catalog**       | `GET /courses?q&category&level&sort` (paid) · `GET /free-resources?q&category&level&format&sort` · `GET /courses/{slug}` (+ viewer's access state) · `GET /categories`                                                                                                                                                                                                                                                                                                                | public, richer signed in |
| **reviews**       | `GET /courses/{id}/reviews` · `PUT /courses/{id}/reviews/me`                                                                                                                                                                                                                                                                                                                                                                                                                          | public / buyer           |
| **prompts**       | `GET /prompts` · `GET /prompts/categories` · `POST /prompts/{id}/use`                                                                                                                                                                                                                                                                                                                                                                                                                 | public / user            |
| **careers**       | `GET /careers/exams` · `GET/PUT /me/exam-reminders`                                                                                                                                                                                                                                                                                                                                                                                                                                   | public / user            |
| **me**            | `GET/PATCH /me` · `POST /me/password` · `POST /me/avatar` · `GET/DELETE /me/sessions` · `GET /me/export` · `DELETE /me`                                                                                                                                                                                                                                                                                                                                                               | user                     |
| **library**       | `GET /me/library` (entitlements + days left)                                                                                                                                                                                                                                                                                                                                                                                                                                          | user                     |
| **learning**      | `GET /me/courses/{slug}/lessons/{id}/view` (signed stream / page URL, watermark text) · `GET /me/courses/{slug}/lessons/{id}/download` (free only) · `GET/POST/DELETE /me/downloads` · `PUT /me/progress` · playback session, key and heartbeat endpoints                                                                                                                                                                                                                             | user + `can_access`      |
| **cart**          | `GET/PUT /me/cart` · `GET/PUT /me/wishlist`                                                                                                                                                                                                                                                                                                                                                                                                                                           | user                     |
| **checkout**      | `GET /checkout/offers?price=` · `POST /checkout/coupons/validate` · `POST /checkout/orders` (`Idempotency-Key`) · `POST /checkout/verify` · `GET /me/orders` · `GET /me/orders/{id}`                                                                                                                                                                                                                                                                                                  | user                     |
| **referrals**     | `GET /me/referrals` · `POST /me/referrals/{friendId}/claim`                                                                                                                                                                                                                                                                                                                                                                                                                           | user                     |
| **notifications** | `GET /me/notifications` · `POST /me/notifications/read` · `POST /me/notifications/clear`                                                                                                                                                                                                                                                                                                                                                                                              | user                     |
| **webhooks**      | `POST /webhooks/razorpay`                                                                                                                                                                                                                                                                                                                                                                                                                                                             | signature only           |
| **admin**         | `courses`, `free-resources`, `media/uploads` (+ `/complete`, status), `prompts` (+ categories), `careers/exams`, `site/{brand,theme,announcement,popup,menu,footer,seo,homepage}`, `site/pages/{slug}`, `users` (+ restrict), `team`, `access` (grant/extend/revoke), `bulk/{access,restrict}`, `offers`, `orders` (+ `/{id}/refund`), `renewals` (+ reminders), `carts`, `broadcasts`, `reviews/{id}/{approve,reject,reply,promote}`, `reports/{name}.xlsx`, `activity`, `dashboard` | staff + permission       |

**Caching of public reads** (this is what makes the launch spike cheap):

| Endpoint                                                                                                                       | Cache                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `/site/config`, `/categories`, `/careers/exams`, `/prompts`, `/courses`, `/free-resources`, `/courses/{slug}` (anonymous part) | Redis 60 s + `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` at Cloudflare; **purged** on admin save |
| Anything under `/me`, `/admin`, `/checkout`                                                                                    | `Cache-Control: no-store`                                                                                             |

---

## 11. Key flows

### 11.1 Sign-up → onboarding

```mermaid
flowchart LR
    a["/register<br/>(email) or Google"] --> b{"Google?"}
    b -->|yes| c["email verified by Google"]
    b -->|no| d["verification email<br/>(can browse meanwhile)"]
    c & d --> e["/welcome<br/>mobile · goals · details"]
    e --> f["PATCH /me<br/>onboarded = true"]
    f --> g["personalised home,<br/>recommendations, exam reminders"]
```

### 11.2 Purchase → access (single course or whole cart)

```mermaid
sequenceDiagram
    autonumber
    actor L as Learner
    participant SPA
    participant API as Flask API
    participant DB as PostgreSQL
    participant RP as Razorpay

    L->>SPA: Pay (plan or cart, optional offer code)
    SPA->>API: POST /checkout/orders {priceIds, coupon} + Idempotency-Key
    API->>DB: read prices from DB, evaluate_coupon(), renewal preview
    API->>DB: INSERT order (pending) + items (snapshots)
    API->>RP: create order (amount in paise)
    API-->>SPA: gateway order id + key id
    SPA->>RP: Razorpay Checkout (UPI / card / net banking)
    RP-->>SPA: payment_id + signature
    SPA->>API: POST /checkout/verify
    API->>API: HMAC-SHA256 signature check (constant-time)
    API->>RP: fetch payment → captured, amount matches
    API->>DB: BEGIN · order paid · payment · entitlements (max(now, current end) + validity) · coupon use · COMMIT
    API-->>SPA: receipt → My Library
    RP-)API: webhook payment.captured (safety net, same fulfil_order, idempotent)
```

### 11.3 The access check (`can_access`)

Ported from the frontend `computeAccess` (library FEATURE.md) and ARCHITECTURE §6.3: hidden/unpublished → admins
only; admin with `content.view` → allowed; free resource or preview lesson → allowed; not signed in → 401; paid →
active entitlement on the course (or an ancestor path) **checked live against `now()`**. One indexed SQL query,
cached in Redis for 60 s per (user, course) and **invalidated on any entitlement change**.

### 11.4 Opening a lesson

```mermaid
flowchart TD
    open(["GET /me/courses/{slug}/lessons/{id}/view"]) --> chk{"can_access?"}
    chk -->|no| deny["402 with plans · or 401"]
    chk -->|free resource| free["signed GET of the original (5 min)<br/>download + print allowed"]
    chk -->|paid| kind{"lesson kind"}
    kind -->|video/audio| hls["playback token (5 min, user + session)<br/>encrypted HLS · key via API · 1 stream"]
    kind -->|pdf/document/image| pages["page images one at a time<br/>signed URLs ≤ 2 min · watermark · rate limit"]
    kind -->|article| art["text in JSON, no-store"]
    kind -->|other file| none["view-only notice<br/>(no original sent)"]
```

### 11.5 Admin upload (any format)

`POST /admin/media/uploads` (checks `content.write`, extension allow-list and blocked list, size per kind) →
presigned **multipart** PUT straight to the private bucket (real progress bar) → `POST …/complete` → server checks
size, **magic bytes** and SHA-256 → Celery `process_media` (video → encrypted HLS, PDF/documents → page images, free
resources keep the original) → status `ready`. Malware scan with ClamAV in the worker before `ready`.

---

## 12. Background jobs

| Job (Celery)            | When               | What                                                                     |
| ----------------------- | ------------------ | ------------------------------------------------------------------------ |
| `process_media`         | on upload complete | Scan, transcode, encrypt, page images, thumbnails                        |
| `send_email`            | on event           | Verify, reset, receipt, refund, Google link notice                       |
| `expiry_reminders`      | daily 09:00 IST    | 7-day and 1-day "access ends" emails (same 7 days as the bell)           |
| `exam_reminders`        | daily 08:00 IST    | Application opens / last date / exam day for learners who asked          |
| `abandoned_cart_offers` | hourly             | Cart waiting 24 h → personal offer (admin rules)                         |
| `reconcile_payments`    | every 15 min       | Pending orders vs Razorpay; completes missed webhooks                    |
| `broadcast_fanout`      | on schedule        | Admin messages to segments (bell + optional email)                       |
| `reencrypt_rotation`    | when a key rotates | Re-encrypt personal fields in batches of 1,000                           |
| `cleanup`               | daily              | Expired sessions and tokens, abandoned multipart uploads, old Redis keys |
| `backup_verify`         | weekly             | Restores last night's backup into a scratch database and runs checks     |

Tasks are **idempotent** (safe to retry), have time limits, and go to separate queues (`media` on its own worker so
transcoding never delays emails or payments).

---

## 13. Performance and launch capacity (2,000+ visits)

### 13.1 Design target

The brief says **at least 2,000 visits at launch**. We design for **10× headroom**: **2,000 people online at the
same time** in the launch hour, not 2,000 per day.

| Assumption                                                      | Value                        |
| --------------------------------------------------------------- | ---------------------------- |
| Concurrent users at peak                                        | 2,000                        |
| API requests per active user                                    | ~1 every 5 s                 |
| **Peak API load**                                               | **~400 requests/s**          |
| Share answered by Cloudflare/Redis cache (public pages, config) | ≥ 60 %                       |
| Load reaching Flask                                             | ~160–200 requests/s          |
| SPA files, images, video segments                               | Never reach Flask (CDN / R2) |

### 13.2 How the load is spread

```mermaid
flowchart LR
    users["2,000 users"] --> cf["Cloudflare<br/>SPA files · images · cached GETs<br/>(~60–80 % of requests)"]
    cf -->|misses + personal requests| caddy["Caddy"]
    caddy --> a1["API #1<br/>4 workers × 8 threads"]
    caddy --> a2["API #2<br/>4 workers × 8 threads"]
    a1 & a2 --> rc[("Redis cache<br/>site config · catalogue · can_access")]
    a1 & a2 --> pgb["PgBouncer<br/>~40 server connections"]
    pgb --> pg[("PostgreSQL")]
    users -.->|video segments, page images| r2[("R2 via CDN")]
```

**Capacity of one API container:** 4 Gunicorn workers × 8 threads = 32 requests in flight. With a typical 20–40 ms
per request (indexed queries, cache hits), that is roughly **800–1,500 requests/s**. Two containers give redundancy
and roughly **3–5× the expected peak**. Add a third container (or a second server) with one line of config.

### 13.3 Performance rules

- Every list endpoint is **paginated** and uses indexes (checked with `EXPLAIN` in review); no N+1 queries
  (`selectinload`).
- Heavy work (media, emails, exports over 10,000 rows) runs in **Celery**, never inside a request.
- Gunicorn `--max-requests 2000 --max-requests-jitter 200` (recycles workers), `--timeout 30`, graceful reload on
  deploy (zero downtime).
- Gzip/Brotli at Caddy and Cloudflare; JSON responses kept small (no unused fields).
- **Targets:** API p95 < 300 ms, p99 < 800 ms, error rate < 0.1 %, video start < 3 s.

### 13.4 Load test before launch (required)

**Locust** scenario that copies real behaviour: 70 % browsing visitors (home, courses, free resources, exams,
prompts), 20 % signed-in learners (library, player, progress heartbeats), 8 % checkout with Razorpay test mode,
2 % admin. Ramp to **2,000 users over 10 minutes**, hold 30 minutes, then a **spike to 4,000**. Pass when the §13.3
targets hold and no database connection waits appear. Repeat after any big change.

### 13.5 Resilience at the edge

Cloudflare WAF managed rules, bot fight mode, rate limiting on `/api/v1/auth/*` and `/api/v1/checkout/*`, "Under
Attack" mode available as a switch. Origin accepts traffic **only from Cloudflare** (firewall + Authenticated Origin
Pulls).

---

## 14. Hosting and deployment

### 14.1 Launch setup (recommended)

```mermaid
flowchart TB
    users["Learners & staff"] --> cf["Cloudflare<br/>DNS · TLS · CDN · WAF · DDoS"]
    cf --> app
    cf --> r2[("Cloudflare R2<br/>media · originals · HLS")]

    subgraph app["App server — VPS 4 vCPU / 8 GB (Mumbai or Bengaluru region)"]
        caddy["Caddy"] --> spa["SPA static files"]
        caddy --> api["api ×2 (Gunicorn)"]
        api --> redis[("Redis")]
        api --> pgb["PgBouncer"]
        wk["worker (emails, payments)"] --> redis
        bt["beat"] --> redis
    end

    subgraph mw["Media worker — VPS 4 vCPU / 8 GB (can be switched off when idle)"]
        mwk["worker -Q media<br/>ffmpeg · PyMuPDF · ClamAV"]
    end

    pgb --> db[("Managed PostgreSQL 17<br/>daily backups · point-in-time recovery<br/>(e.g. DigitalOcean, AWS RDS, Neon)")]
    mwk --> db
    mwk --> redis
    mwk --> r2
    api --> r2
    db -.-> bk[("Encrypted off-site backups<br/>(second provider / bucket)")]
```

**Why managed PostgreSQL even on a budget:** backups, point-in-time recovery, patching and failover are the riskiest
things to run yourself, and the database is the only part that cannot be rebuilt from Git. Everything else is
stateless and replaceable. A cheaper all-in-one option (PostgreSQL as a container on the app server, with
WAL-G archiving to R2) works too and is shown in ARCHITECTURE §14.2 Option A.

Rough monthly cost (check current prices before buying): app VPS + media VPS ≈ ₹3,000–6,000; managed PostgreSQL
(2 vCPU / 4 GB) ≈ ₹2,500–5,000; R2 storage ≈ ₹100–150 per 100 GB with **no egress fees**; Cloudflare free or Pro;
Amazon SES ≈ ₹10 per 1,000 emails.

### 14.2 Growth path (no code changes)

```mermaid
flowchart LR
    s1["Stage 1 · Launch<br/>1 app VPS + media VPS<br/>managed Postgres · R2"] --> s2["Stage 2 · Growing<br/>2 app VPS behind a load balancer<br/>managed Redis · Postgres read replica for reports"]
    s2 --> s3["Stage 3 · Large<br/>containers on Kubernetes / ECS / Cloud Run<br/>autoscaling API + workers"]
```

The API is stateless (sessions in PostgreSQL/Redis, files in R2), so scaling is "run more copies".

### 14.3 CI/CD

```mermaid
flowchart LR
    pr["Pull request"] --> ci["GitHub Actions<br/>ruff · mypy · pytest (+ PostgreSQL service)<br/>frontend npm run check<br/>pip-audit · npm audit · Trivy image scan"]
    ci --> main["Merge to main"]
    main --> build["Build Docker images<br/>tag = git SHA · push to registry"]
    build --> stg["Deploy to staging<br/>flask db upgrade · smoke tests"]
    stg --> appr{"Manual approval"}
    appr --> prod["Deploy to production<br/>migrate → rolling restart → /readyz check"]
    prod -->|health fails| rb["Automatic rollback<br/>to previous image tag"]
```

**Migration rule:** migrations are **backwards compatible** (expand → deploy code → contract later), so a rollback
of the code never needs a rollback of the database.

---

## 15. Migration and portability

### 15.1 Why moving host is easy

1. **Same Docker images** locally, on staging and in production.
2. **All configuration in environment variables** (§18.2); nothing host-specific in code.
3. **Schema** rebuilt anywhere with `flask db upgrade`.
4. **Storage** through the S3 API only: MinIO → R2 → S3 → Spaces → B2 is an endpoint + key change.
5. **Encryption keys belong to the app**, not the database provider.

### 15.2 Moving the database to a new host

```mermaid
flowchart LR
    old[("Old PostgreSQL")] -->|"1 · logical replication<br/>(publication → subscription)"| new[("New PostgreSQL")]
    old -->|"or 1 · pg_dump -Fc → pg_restore<br/>(small downtime)"| new
    new --> verify["2 · verify row counts + checksums"]
    verify --> switch["3 · maintenance page 1–2 min<br/>change DATABASE_URL · restart"]
    switch --> done["4 · old DB read-only for 7 days, then removed"]
```

Files: `rclone sync old:bucket new:bucket` (then switch `S3_ENDPOINT`). DNS: Cloudflare, so switching servers is
instant.

---

## 16. Security hardening checklist

| Area            | Control                                                                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OWASP Top 10    | Server-side permission checks; parameterised SQLAlchemy; Pydantic validation with length limits; no `eval`/`pickle` of user data                                     |
| Headers (Caddy) | HSTS (preload), CSP (`default-src 'self'`, Razorpay and Google origins allowed explicitly), `frame-ancestors 'none'`, `nosniff`, Referrer-Policy, Permissions-Policy |
| Cookies         | `__Host-` prefix, `HttpOnly`, `Secure`, `SameSite=Strict`                                                                                                            |
| CSRF            | Refresh cookie used only on `/auth/refresh` and `/auth/logout`, which also check `Origin`; everything else uses Bearer tokens                                        |
| Open redirects  | `next` accepted only as a same-site path (same rule as the frontend `safeRedirectPath`)                                                                              |
| Brute force     | Flask-Limiter + Cloudflare rules + Turnstile after failures; account lock 15 min after 10 failures                                                                   |
| Uploads         | Allow-list + blocked extensions (exe, scripts, SVG, HTML…), size limits, magic bytes, ClamAV, private bucket, processing in a separate worker                        |
| Payments        | Price from DB; HMAC signature (constant-time); payment re-fetched; webhook signature + dedupe; hourly reconciliation                                                 |
| Secrets         | Environment / Docker secrets / KMS only; separate per environment; rotated yearly or on staff change                                                                 |
| Dependencies    | Pinned with hashes (`uv` lock); Dependabot; `pip-audit` and Trivy in CI                                                                                              |
| Containers      | Non-root user, read-only root filesystem, no shell in production images where possible                                                                               |
| Admin           | TOTP 2FA, 12 h sessions, full audit log, last owner protected                                                                                                        |
| Privacy         | Field encryption (§8), no personal data in logs/URLs, data export and deletion                                                                                       |
| Testing         | Automated security tests (§19) + an external penetration test before launch                                                                                          |

---

## 17. Observability, backups and disaster recovery

### 17.1 Monitoring

| Signal   | Tool                                                      | Alert when                                                      |
| -------- | --------------------------------------------------------- | --------------------------------------------------------------- |
| Errors   | Sentry                                                    | New error type, or > 1 % of requests failing                    |
| Uptime   | Uptime Kuma / Better Stack on `/readyz` and the home page | Down for 1 minute                                               |
| Metrics  | Prometheus exporter + Grafana (or a hosted equivalent)    | p95 > 300 ms for 5 min, queue > 100 jobs, DB connections > 80 % |
| Payments | Reconciliation job report                                 | Any paid-at-gateway order not paid in our DB                    |
| Security | Audit log + login anomaly checks                          | Refresh-token reuse, many failed logins, mass exports           |

### 17.2 Backups and recovery

| What              | How                                                                        | Kept                   |
| ----------------- | -------------------------------------------------------------------------- | ---------------------- |
| PostgreSQL        | Managed daily snapshots + **point-in-time recovery** (WAL)                 | 14–30 days             |
| PostgreSQL (copy) | Nightly `pg_dump`, encrypted with **age**, uploaded to a second provider   | 30 days + monthly × 12 |
| Media (R2)        | Bucket versioning + weekly `rclone` copy of originals to a second provider | 30 days                |
| Site settings     | Versioned in `site_settings` (admin undo)                                  | Forever                |
| Keys              | Root key + backup key stored offline by the owner (two copies)             | —                      |

**Targets:** lose at most **5 minutes** of data (RPO), back online within **1 hour** (RTO). A **restore test runs
weekly** (`backup_verify`) and a full disaster drill quarterly.

---

## 18. Repository layout and configuration

### 18.1 Layout

```
backend/
├── Dockerfile                 ← multi-stage, non-root, Python 3.13 slim + ffmpeg for the media image
├── pyproject.toml / uv.lock   ← pinned dependencies
├── migrations/                ← Alembic (Flask-Migrate)
├── app/
│   ├── __init__.py            ← create_app(): config, extensions, blueprints, error handlers
│   ├── wsgi.py                ← Gunicorn entry point
│   ├── core/
│   │   ├── config.py          ← pydantic-settings
│   │   ├── db.py              ← engine, session, Base, UUIDv7
│   │   ├── crypto.py          ← AES-GCM, HKDF key ring, blind index, EncryptedText type
│   │   ├── security.py        ← Argon2id, JWT (Ed25519), refresh rotation, TOTP
│   │   ├── permissions.py     ← require_user, require_permission
│   │   ├── cache.py  limiter.py  storage.py (S3)  email.py  errors.py  logging.py
│   ├── modules/
│   │   ├── auth/  account/  catalog/  media/  access/  learning/
│   │   ├── cart/  checkout/  payments/ (gateways/razorpay.py)
│   │   ├── cms/  prompts/  careers/  reviews/  notifications/
│   │   └── admin/  audit/
│   └── tasks/
│       ├── celery_app.py      ← Celery factory with Flask app context
│       └── schedule.py        ← beat schedule (§12)
├── scripts/                   ← seed demo data (same as frontend mocks), rotate keys, backup, restore
└── tests/                     ← pytest: unit (rules), API (Flask test client), security, load (Locust)
```

### 18.2 Environment variables (`.env.example`, no real values)

| Group    | Variables                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| App      | `APP_ENV`, `SITE_URL`, `API_BASE_PATH=/api/v1`, `LOG_LEVEL`, `SENTRY_DSN`                                                                   |
| Database | `DATABASE_URL` (via PgBouncer), `DATABASE_DIRECT_URL` (migrations)                                                                          |
| Redis    | `REDIS_URL`                                                                                                                                 |
| Storage  | `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET_PUBLIC`, `S3_BUCKET_ORIGINALS`, `S3_BUCKET_DELIVERY`, `CDN_URL`    |
| Auth     | `JWT_PRIVATE_KEY_FILE`, `JWT_PUBLIC_KEYS_FILE`, `PASSWORD_PEPPER_FILE`, `ACCESS_TOKEN_MINUTES=15`, `REFRESH_TOKEN_DAYS=30`, `MAX_DEVICES=2` |
| Google   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET_FILE`, `GOOGLE_REDIRECT_URI`                                                                      |
| Crypto   | `ROOT_KEY_FILE` (or `KMS_KEY_ID`), `ACTIVE_KEY_VERSION`                                                                                     |
| Payments | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET_FILE`, `RAZORPAY_WEBHOOK_SECRET_FILE`                                                               |
| Email    | `EMAIL_PROVIDER`, `SMTP_*` or `SES_*`, `EMAIL_FROM`                                                                                         |
| Edge     | `TURNSTILE_SECRET_FILE`, `TRUSTED_PROXY_CIDRS` (Cloudflare ranges)                                                                          |

Secrets are passed as **files** (`*_FILE`, Docker secrets), never as plain environment values in production.

### 18.3 Local development

`docker compose up` starts PostgreSQL, Redis, MinIO (buckets created), Mailpit, the API with hot reload, worker,
beat and the Vite dev server (proxying `/api`). Google sign-in works locally with a separate OAuth client whose
redirect URI is `http://localhost:5173/api/v1/auth/google/callback`; Razorpay uses Test Mode keys.

---

## 19. Testing strategy

| Level         | What                                                                                                                                                                            | Tool                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Rules (unit)  | Same cases as the frontend tests: access decision, renewal end date, coupons, referrals, lesson policy, upload rules, site rules                                                | pytest                                                        |
| API           | Every endpoint: happy path, validation errors, permission denied for each role, `/me` isolation (user A never sees user B)                                                      | pytest + Flask test client + real PostgreSQL (Testcontainers) |
| Auth & crypto | Token rotation and reuse detection, Google callback (mocked IdP: bad nonce, bad audience, unverified email, linking rules), encryption round-trip, AAD swap fails, key rotation | pytest                                                        |
| Payments      | Signature forgery refused, amount mismatch refused, webhook replay is a no-op, refund removes access                                                                            | pytest + recorded Razorpay fixtures                           |
| Contract      | Generated OpenAPI matches the frontend's generated types (CI fails on drift)                                                                                                    | openapi-typescript diff                                       |
| Load          | §13.4 scenario                                                                                                                                                                  | Locust                                                        |
| Security      | OWASP ZAP baseline scan on staging; dependency and image scans; external pen test before launch                                                                                 | ZAP, pip-audit, Trivy                                         |

Coverage goal: **90 %+ on `rules.py` and `service.py`** of access, checkout, payments and auth.

---

## 20. Delivery plan

| Phase                        | Scope                                                                                                                       | Done when                                                   |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| **0 · Foundation**           | Repo, Docker Compose, Flask app factory, config, DB + Alembic, crypto module, logging, CI                                   | `/readyz` green locally and in CI                           |
| **1 · Identity**             | Register, login, refresh rotation, Google OIDC, verify/reset email, sessions & devices, roles/permissions, staff 2FA, audit | Frontend `mockAuthApi` replaced; all auth tests pass        |
| **2 · Content & site**       | Courses + free resources, uploads + processing, Prompt studio, exam calendar, categories, site config & pages               | Admin builds the public site from the panel                 |
| **3 · Access & commerce**    | `can_access`, library, cart/wishlist, offers, Razorpay checkout + webhooks, refunds, referrals, renewals                    | ₹1 test purchase grants and refund removes access           |
| **4 · Protected viewing**    | Encrypted HLS, page images, watermark, downloads (paid = save to account, free = file), progress                            | Paid files never reachable as originals (verified by tests) |
| **5 · Engagement & reports** | Notifications, broadcasts, reminders, abandoned carts, reviews, dashboard, revenue, Excel exports                           | Every admin screen on real data                             |
| **6 · Launch hardening**     | Load test (2,000 → 4,000 users), security review + pen test, backups + restore drill, monitoring, production deploy         | §13.3 targets met; go-live checklist signed off             |

**Go-live checklist:** domain on Cloudflare → production secrets generated and stored offline → managed PostgreSQL +
`flask db upgrade` → R2 buckets + CORS → Google OAuth client (production redirect URI, verified consent screen) →
Razorpay live keys + webhook → SES with SPF, DKIM, DMARC → monitoring and alerts → backup + restore test → load test →
₹1 live purchase and refund.

---

## 21. Open decisions

| #   | Decision                     | Options                                              | Recommendation                                                           |
| --- | ---------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------ |
| 1   | Database hosting at launch   | Managed PostgreSQL · container on the VPS            | **Managed** (backups and recovery are the riskiest part to run yourself) |
| 2   | Root key storage             | Secret file on the server · cloud KMS · Vault        | Secret file + offline copy at launch; KMS when moving to Stage 2         |
| 3   | Encrypt email at field level | Yes (exact-match admin search) · No (partial search) | **Yes**, as designed in §8; revisit only if support needs partial search |
| 4   | Video protection             | Self-hosted AES-128 HLS · DRM provider               | Self-hosted first; `VideoProvider` interface ready for DRM               |
| 5   | Max devices per learner      | 1 · 2 · 3                                            | 2 devices, 1 video stream                                                |
| 6   | Email provider               | Amazon SES · Resend · SMTP of the host               | SES (lowest cost, good Indian deliverability)                            |
| 7   | Phone verification (OTP)     | None · SMS OTP · WhatsApp OTP                        | Not at launch (Google/email verified); add OTP if fake sign-ups appear   |
| 8   | Region                       | Mumbai · Bengaluru · Singapore                       | India region (latency and DPDP comfort)                                  |

---

_End of document — version 1.0 (11 December 2026). Next step: review §4 (database), §6 (Google login), §8
(encryption) and §21 (open decisions), then approve Phase 0._
