# GrowWithDillep

A self-contained, portable **paid content & learning platform** where administrators control all content, pricing, and site layout from an admin dashboard, and sell logged-in learners **time-limited, view-only access** to paid courses while offering **downloadable/printable free resources**, an **AI Prompt Studio**, and an **Exam Calendar**.

> **Related Docs:** [ARCHITECTURE.md](ARCHITECTURE.md) · [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) · [LOGIN.md](LOGIN.md) · [backend/README.md](backend/README.md)

---

## 1. Quick Start (Local Development)

Run both the Flask API (`http://localhost:8000`) and Vite React SPA (`http://localhost:5173`) with one command from the repository root:

```bash
npm run dev
```

First-time setup requires `backend/.venv`, `backend/.env`, database migrations (`flask db upgrade`), demo seed (`flask seed --demo`), and `frontend/node_modules` (see [backend/README.md](backend/README.md)).

---

## 2. Technology Stack

| Layer | Technologies & Versions | Purpose |
| :--- | :--- | :--- |
| **Orchestration** | Node.js `>=22`, [`dev.mjs`](dev.mjs) | Single-command local dev runner (boots Flask + healthcheck + Vite) |
| **Frontend Core** | React `19.3`, TypeScript `~7.0`, Vite `8.4`, React Router `8.5` | SPA, lazy-loaded route chunks, strict feature isolation |
| **UI & Styling** | MUI `9.6`, `@mui/x-data-grid`, `@mui/x-date-pickers`, Emotion `11`, `@fontsource/inter` | Design system, 7 theme presets + custom colors, dark/light mode |
| **State & Data** | Redux Toolkit `2.16` (lazy slice injection), TanStack Query `5`, React Hook Form `7`, Zod `4` | Client/server state, form validation, live 15s version polling |
| **Media & Export** | `hls.js` `1.7`, custom `YouTubePlayer`, custom [`xlsx.ts`](frontend/src/lib/xlsx.ts) | Video playback, zero-dependency `.xlsx` report generation |
| **Frontend QA** | Vitest `5`, Testing Library, MSW `3`, Playwright `1.66`, Oxlint `1.94`, Prettier `3.10` | Unit/component tests, E2E browser tests, linting, formatting |
| **Backend Core** | Python `3.12+`, Flask `3.1`, Pydantic `2.9`, Waitress (Win) / Gunicorn (Linux) | App factory with 14 modular Blueprints |
| **Database & ORM** | SQLAlchemy `2.0`, Flask-SQLAlchemy `3.1`, Flask-Migrate / Alembic `4.0` | SQLite locally (`instance/app.db`), PostgreSQL 17 (`psycopg`) in prod |
| **Security & Auth** | `argon2-cffi`, `pyjwt[crypto]` (Ed25519), `cryptography` (AES-256-GCM), `pyotp`, `flask-limiter` | Password hashing, JWTs, field-level PII encryption, 2FA TOTP, rate limits |
| **Backend QA** | `pytest 8`, [`e2e_server.py`](backend/e2e_server.py) | HTTP endpoint tests with in-memory SQLite + ephemeral E2E test server |

---

## 3. System Architecture & Data Flow

```mermaid
flowchart LR
    SPA["React 19 SPA<br/>(Vite :5173)"] -->|"/api/v1/* (proxy)"| Flask["Flask 3.1 API<br/>(14 Blueprints :8000)"]
    Flask --> Auth["Core Security<br/>Ed25519 JWT · AES-256-GCM · Argon2id"]
    Flask --> DB[("SQLAlchemy 2<br/>SQLite (dev) / PostgreSQL 17 (prod)")]
    Flask --> Storage["Local Storage / S3-R2<br/>(Signed 5-min URLs)"]
    SPA -.->|"15s poll /bootstrap/version"| Flask
```

- **Symmetrical Modular Monolith:** Every domain has a matching backend module in `backend/app/modules/<name>/` and frontend feature in `frontend/src/features/<name>/`.
- **Shared Core & Services:**
  - `backend/app/core/`: `access.py` (entitlement engine), `auth.py` (guards & permissions), `crypto.py` (AES-256-GCM + HKDF + blind indexes), `tokens.py` (Ed25519 JWT + opaque refresh tokens), `audit.py`, `mailer.py`, `storage.py`, `errors.py`.
  - `backend/app/services/`: `access.py`, `catalog.py`, `coupons.py`, `viewer.py`.
- **Live Sync Without Reloads:** [`LiveUpdates.tsx`](frontend/src/app/providers/LiveUpdates.tsx) polls `/api/v1/bootstrap/version` every 15 seconds (pausing when the tab is hidden) so admin edits to the homepage, prices, or announcements appear immediately for active users.

---

## 4. Complete Feature & Element Breakdown

### 4.1 Authentication & Security (`auth` / `account`)
- **Backend Elements:**
  - Email + password registration/login with Argon2id hashing + optional `PASSWORD_PEPPER`, disposable-email blocking, and `/password-key` sealed password support.
  - Google Sign-In via OpenID Connect (`/google/start`, `/google/callback`).
  - **Tokens & Sessions:** 15-minute Ed25519 (`EdDSA`) access JWT kept in browser memory ([`http.ts`](frontend/src/api/http.ts)) + 256-bit opaque refresh token in an `httpOnly` cookie; max device limit (`MAX_DEVICES=2`); session listing & "log out of all devices".
  - **Field-Level PII Encryption:** Personal fields encrypted with AES-256-GCM (`v1:` key versioning, AAD column binding) + HMAC-SHA256 blind indexes for exact-match email lookups ([`crypto.py`](backend/app/core/crypto.py)).
  - **Staff 2FA:** TOTP authenticator setup/enable/disable/verify via `pyotp`.
- **Frontend Elements:** `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `VerifyEmailPage`, `AuthCompletePage`, `WelcomePage` (onboarding), `AccountDashboardPage`, `ProfilePage`, `OrdersPage`, `OrderReceiptPage`, `WishlistPage`, `ReferPage` (invite/referral claims), `AppPasswordField`.

### 4.2 Course Catalog & Free Resources (`catalog`)
- **Backend Elements:** `Category`, `Section`, `Course`, `CourseModule`, `Lesson`, `Product`, `Price`, `MediaAsset` models. Supports `draft` / `published` / `scheduled` / `archived` states and `public` / `members` / `paid` / `hidden` visibility.
- **Frontend Elements:** `CoursesPage`, `CourseDetailPage`, `FreeResourcesPage`, pricing plan selectors, preview lesson indicators.

### 4.3 Time-Limited Access & Library (`library`)
- **Backend Elements:** `Entitlement` model (`user_id`, `resource_path`, `starts_at`, `expires_at`, `status`). Server-side `compute_access()` ([`access.py`](backend/app/core/access.py)) evaluates `hidden`, `admin`, `public`, `preview`, `login_required`, `members`, `expiring` (≤7 days left), `owned`, `expired`, and `locked`.
- **Frontend Elements:** `MyLibraryPage` showing owned courses, active/expiring/expired badges, and expiry countdowns.

### 4.4 Protected Learning & Content Viewer (`learning`)
- **Backend Elements:**
  - `/learn/<slug>/lessons/<lesson_id>` verifies access live on every request and issues 5-minute signed URLs (`/api/v1/files/<token>`).
  - `/files/<token>` sets `Cache-Control: private, no-store` and strict `Content-Security-Policy` (`frame-ancestors 'self'` for PDFs, `sandbox` for other files).
  - `SavedDownload` model (`/me/downloads`) lets buyers bookmark paid lessons in their account while access is active; free courses allow actual file download & print (`canDownload`, `canPrint`).
- **Frontend Elements:**
  - `CoursePlayerPage`, `DownloadsPage`, `LessonList`, `LessonActions`.
  - [`LessonViewer.tsx`](frontend/src/features/learning/components/LessonViewer.tsx): `<video controlsList="nodownload noremoteplayback" disablePictureInPicture>`, `<iframe src="...#toolbar=0&navpanes=0">` for PDFs, `YouTubePlayer` for YouTube lessons.
  - [`ProtectedFrame.tsx`](frontend/src/features/learning/components/ProtectedFrame.tsx): Tiled identity watermark (viewer email + phone), disabled text selection/context menu/drag, and `@media print { display: none }`.

### 4.5 Commerce, Cart & Checkout (`cart`, `checkout`)
- **Backend Elements:** `CartItem`, `WishlistItem`, `Order`, `Payment`, `Coupon`, `CouponRedemption`, `ReferralClaim`. Server-side coupon validation, GST calculation (`GST_PERCENT=18`), Razorpay webhook handler (`/checkout/webhooks/razorpay`), mock payment provider for local dev, and order refunds (which revoke access).
- **Frontend Elements:** `CartPage`, `CheckoutPage`, `OrderSuccessPage`, coupon input, offer banners.

### 4.6 Engagement: Prompts, Exam Calendar, Reviews & Notifications (`prompts`, `careers`, `reviews`, `notifications`)
- **Prompts Studio:** `PromptCategory` & `Prompt` models (text, link, or file prompts with usage tracking) + `PromptStudioPage` & `PromptDialog`.
- **Exam Calendar:** `Exam` & `ExamReminder` models + `ExamCalendarPage` with user reminder toggles.
- **Reviews:** `Review` model (1 review per learner per course, moderation, admin replies, promotion to homepage testimonials).
- **Notifications:** `Broadcast` & `NotificationState` models for admin announcements and user read/clear state.

### 4.7 Dynamic CMS & Site Control (`cms`)
- **Backend Elements:** `SiteSetting` (JSON config) & `LegalPage` models; admin endpoints for brand/theme, announcement bar, navigation menu, homepage sections, footer, WhatsApp chat widget, SEO, promo popup, and legal pages.
- **Frontend Elements:** `HomePage`, `LegalPage`, `SiteLayout` (`SiteHeader`, `MobileNav`, `SiteFooter`, `AnnouncementBar`, `PromoPopup`, `WhatsAppChat`), and 15+ homepage blocks (`HeroBlock`, `HeroPortrait`, `HeroStats`, `FeaturedCourses`, `RecommendedCourses`, `ExamTeaser`, `UpcomingExams`, `GoalPickerBlock`, `HighlightsBlock`, `StatsBlock`, `PromoCarousel`, `Testimonials`, `FaqBlock`, `LogosBlock`, `ImageBannerBlock`, `CtaBlock`, `Countdown`).
- **Theming:** 7 built-in presets (`midnight_blue`, `emerald_growth`, `royal_indigo`, `ocean_teal`, `sunset_orange`, `crimson_gold`, `corporate_slate`) + `custom` primary/secondary colors + dark/light mode toggle.

### 4.8 Admin Panel & Reporting (`admin`)
- **Backend Elements:** `AuditEntry`, `UserBatch` models; permission-based RBAC (`owner`, `co-admin`, `content editor`, `support`, `finance`); user restriction, role assignment, manual grant/extend/revoke/restore access, bulk access/restrict, batch management, renewal reminders, abandoned cart offers, audit log.
- **Frontend Elements:** 20 dedicated admin pages (`DashboardPage`, `RevenuePage`, `OrdersPage`, `OffersPage`, `ContentListPage`, `CourseEditorPage`, `FreeResourcesPage`, `FreeResourceEditorPage`, `UsersPage`, `UserDetailPage`, `BulkAccessPage`, `RenewalsPage`, `AbandonedCartsPage`, `CareersAdminPage`, `PromptsAdminPage`, `ReviewsAdminPage`, `NotificationsAdminPage`, `SiteSettingsPage`, `TeamPage`, `ActivityPage`), plus `AppDataTable` and client-side `.xlsx` Excel exports.

---

## 5. Planned Upgrades & Roadmap

1. **Media Protection Upgrade:** Implement FFmpeg encrypted HLS transcoding (wired to `hls.js`) and backend PDF-to-watermarked-image rendering.
2. **Background Workers & Scheduled Jobs:** Add Celery + Redis for async emails, transcoding, and automated 7-day / 1-day expiry reminders.
3. **Cloud Storage (S3 / Cloudflare R2):** Wire `app/core/storage.py` to presigned `PUT`/`GET` S3/R2 URLs.
4. **OpenAPI Spec Generation:** Expose `/openapi.json` from Flask so `npm run gen:api` stays in sync with backend Pydantic schemas.
5. **Security & Learning Enhancements:** Cloudflare Turnstile after failed logins, Razorpay reconciliation job, lesson progress tracking/resume, and quizzes/mock tests.
