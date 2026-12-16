# Content Platform — Architecture & Design

|                 |                                                                                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Document**    | Architecture & design (planning, before any code)                                                                                                                              |
| **Version**     | 0.1 — draft for review                                                                                                                                                         |
| **Date**        | 2 December 2026                                                                                                                                                                |
| **Stack**       | React 19 · TypeScript 7 · Vite 8 · MUI 9 · React Router 8 · TanStack Query 5 · Python FastAPI · SQLAlchemy 2 · Alembic · Pydantic · PostgreSQL · Redis · S3-compatible storage |
| **Build order** | Develop locally first (Docker Compose), then move to a paid server                                                                                                             |
| **Reference**   | _Creator Platform — Project Handbook v1.1_ (the current Next.js + Supabase site)                                                                                               |

> **Backend:** the backend is now **Python Flask**. [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) is the source of
> truth for the backend (framework, database, Google login, encryption, hosting, capacity). Where this document says
> FastAPI, read Flask; the access model, content protection and flows below still apply.

> Diagrams are written in **Mermaid**. They render on GitHub and in VS Code (with the
> "Markdown Preview Mermaid Support" extension).

---

## Contents

1. [Core objective](#1-core-objective)
2. [Actors and the admin ↔ user relationship](#2-actors-and-the-admin--user-relationship)
3. [Requirements](#3-requirements)
4. [System architecture](#4-system-architecture)
5. [Backend design — modular monolith](#5-backend-design--modular-monolith)
6. [The access model (heart of the system)](#6-the-access-model-heart-of-the-system)
7. [Content protection — "view, never download"](#7-content-protection--view-never-download)
8. [Key flows](#8-key-flows)
9. [Data model](#9-data-model)
10. [API design](#10-api-design)
11. [Frontend architecture](#11-frontend-architecture)
12. [Security model](#12-security-model)
13. [Local development environment](#13-local-development-environment)
14. [Moving to a paid server](#14-moving-to-a-paid-server)
15. [Repository structure](#15-repository-structure)
16. [Operations: background jobs, logs, backups](#16-operations-background-jobs-logs-backups)
17. [Delivery roadmap](#17-delivery-roadmap)
18. [Open decisions](#18-open-decisions)

---

## 1. Core objective

### 1.1 In one sentence

> **A paid content platform where the admin controls everything — content, layout and who can see what — and sells
> logged-in users _time-limited, view-only_ access to that content.**

### 1.2 The five things the system must do

| #   | Objective                              | What it means in practice                                                                                                                                                                                                                                                                                                                                                          |
| --- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Admin controls everything, anytime** | Create and edit courses with files in **any format** (video, audio, PDF, documents, images, articles, other files) **and their prices in one place**, free AI prompts (Prompt studio) and the exam calendar, and control the site itself (homepage sections, menu, theme, announcements, legal pages, prices) from the admin panel, with no code changes or redeploys.             |
| 2   | **Admin decides who sees what**        | Every course is **free** (anyone opens it; files can be downloaded and printed) or **paid** (sold by plan; files open only inside the buyer's account). The admin can also grant or revoke access to a single user by hand. Visitors can browse every public page; any click on a button, link or field asks them to log in. Admin and co-admins can export every report to Excel. |
| 3   | **Users pay for access**               | A user with an account buys a product (for example "SSC CGL course — 90 days"). Payment is verified on the server, then access is granted automatically.                                                                                                                                                                                                                           |
| 4   | **Access expires**                     | Every purchase has a start and an end date. After the end date the content locks again on its own. Users can renew or extend.                                                                                                                                                                                                                                                      |
| 5   | **Paid content cannot be downloaded**  | Videos are streamed in encrypted pieces. PDFs are shown as watermarked page images. The original files of paid courses are **never** sent to the browser; "download" means _save to my account_, which stops working when access ends. Printing is blocked. Free course files are the exception: downloadable and printable.                                                       |

### 1.3 What changes compared to the current Creator Platform (handbook v1.1)

| Topic           | Current platform (handbook)                                                 | New platform                                                                              |
| --------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Stack           | Next.js 16 + Supabase + Vercel                                              | React SPA + FastAPI + PostgreSQL + S3-compatible storage, **self-contained and portable** |
| Hosting lock-in | Tied to Supabase (auth, RLS, storage) and Vercel                            | Plain Docker containers that run on any server or cloud                                   |
| Access length   | Lifetime ("Lifetime access on your account")                                | **Time-limited** access with an expiry date, renewals and extensions                      |
| Videos          | YouTube unlisted / Vimeo links (anyone with the link can watch or share it) | **Self-hosted encrypted HLS** that only plays for the buyer; DRM provider optional        |
| PDFs            | Downloaded through 60-second signed links                                   | **View only**, with watermarked page images in an in-app viewer and no download           |
| Access unit     | A course                                                                    | Any **resource**: a single item, a course, a collection or a whole site section           |
| Admin roles     | Admin / student                                                             | Fine-grained admin roles (owner, content editor, support, finance)                        |

**Kept from the handbook** (it works well): admin-managed categories, homepage and menu manager, themes and dark
mode, announcement bar, legal pages, pluggable payment gateways (Razorpay first, Cashfree later), idempotent
webhooks, prices always read from the database, newsletter, testimonials, jobs and articles sections, and SEO settings.

### 1.4 Design principles

1. **The server decides.** The browser is never trusted for prices, roles or access. Every protected request is checked on the server.
2. **Access is data, not code.** "Who can see what, until when" lives in database tables (entitlements). The admin changes it from the UI.
3. **Stream, never ship files.** Protected originals stay in private storage. Users receive only short-lived, user-bound pieces.
4. **Portable by default.** Everything is configured through environment variables, talks to storage through the S3 API and changes the database only through Alembic migrations. Moving hosts means changing configuration, not code.
5. **Start as one app, split later.** Begin with a modular monolith (one backend split into clear modules) and a worker. Split modules out only if load requires it.

---

## 2. Actors and the admin ↔ user relationship

### 2.1 Actors

| Actor        | Who                               | Can do                                                                          |
| ------------ | --------------------------------- | ------------------------------------------------------------------------------- |
| **Visitor**  | Not logged in                     | See public pages, previews, prices; sign up                                     |
| **Member**   | Registered, logged in             | Everything a visitor can, plus "members only" content, profile, purchase        |
| **Customer** | Member with ≥1 active entitlement | Everything a member can, plus view the paid content they hold, until it expires |
| **Admin**    | Staff account with an admin role  | Manage content, site, products, users and access according to their role        |

### 2.2 Admin roles (role-based access control)

| Role               |                              Content                              |                               Site layout & settings                               |      Products & prices      | Users & access grants  | Orders & refunds | Admin management |
| ------------------ | :---------------------------------------------------------------: | :--------------------------------------------------------------------------------: | :-------------------------: | :--------------------: | :--------------: | :--------------: |
| **Owner**          |                                ✅                                 |                                         ✅                                         |             ✅              |           ✅           |        ✅        |        ✅        |
| **Co-admin**       | ✅ (courses **with their prices**, free resources, Prompt studio) | ✅ (homepage, branding, footer, SEO, pop-up, legal pages, messages, exam calendar) | course prices ✅ · offers — | ✅ grant/extend/revoke |       view       |        —         |
| **Content editor** |       ✅ (paid courses, Prompt studio; not free resources)        |                                         ✅                                         |              —              |           —            |        —         |        —         |
| **Support**        |                               view                                |                                         —                                          |            view             | ✅ grant/extend/revoke |       view       |        —         |
| **Finance**        |                                 —                                 |                                         —                                          |             ✅              |          view          |        ✅        |        —         |

Roles are stored as **permissions** (for example `content.write`, `site.write`, `access.grant`, `orders.refund`), so
new roles can be created later without code changes. You can't remove the last Owner (same rule as in the handbook).
Co-admins (`content.view`, `content.write`, `site.write`, `access.grant`, `users.view`, `orders.view`,
`reports.export`, `resources.manage`) cannot manage staff, restrict users, run offers or refund. Free resources
(`/admin/free-resources`: add, edit, publish, delete) need `resources.manage`, which only the owner and co-admins have.

### 2.3 The relationship

```mermaid
flowchart LR
    A["👤 Admin"] -->|uploads & edits| C["Content<br/>videos · PDFs · articles · images"]
    A -->|organises into| R["Resources<br/>item · course · collection · site section"]
    A -->|sets visibility| V{"Public / Members / Paid"}
    A -->|creates & prices| P["Products<br/>price + validity period"]
    P -->|unlocks| R
    U["👥 User"] -->|buys| P
    P -->|creates| E["Entitlement<br/>user + resource + starts_at + expires_at"]
    A -->|grants · extends · revokes| E
    E -->|allows viewing until expiry| R
    R --> C
```

**In words:** the admin creates **content**, groups it into **resources**, and puts resources inside **products** that
have a **price** and a **validity period**. When a user pays, the system creates an **entitlement**: the record that
says _this user may view this resource from date X to date Y_. The admin can also create, extend or revoke
entitlements by hand.

---

## 3. Requirements

### 3.1 Functional

| Area                     | Requirements                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Accounts**             | Sign-up with email verification, login, logout, forgot/reset password, profile, strong-password rules, disposable-email block, optional Google login, "log out of all devices".                                                                                                                                                                                              |
| **Content (admin)**      | One **Courses** module: course details, modules → lessons with files in any format (blocked: programs, scripts, SVG/HTML), free/paid type and price plans saved together; Prompt studio (text, PDF/doc, link prompts; categories); exam calendar; categories; draft/published/scheduled/archived states; free-preview flag; bulk upload; upload progress; processing status. |
| **Site control (admin)** | Homepage sections (show/hide, reorder, headings), top menu, announcement bar, 8 themes + custom, dark mode, brand/logo, legal pages, SEO & analytics, payment gateway settings.                                                                                                                                                                                              |
| **Access (admin)**       | Set visibility per resource; create products with price and validity; grant/extend/revoke access per user; see each user's entitlements and their expiry.                                                                                                                                                                                                                    |
| **Commerce**             | Product page, checkout via Razorpay (pluggable gateway), server-side verification, webhooks, order history, invoices, coupons/discounts, refunds (refund removes access), renewals.                                                                                                                                                                                          |
| **Learning / viewing**   | "My Library" with expiry countdown; course player with a protected viewer for paid lessons (watermark, no copy, no print); **My downloads** (paid lessons saved in the account, available only while access lasts); free course files downloadable and printable; progress tracking and resume.                                                                              |
| **Notifications**        | Emails: verify, reset, purchase receipt, "access expires in 7 days / 1 day", "access expired — renew".                                                                                                                                                                                                                                                                       |
| **Engagement**           | New-video popup, newsletter, testimonials (moderated), contact form, search.                                                                                                                                                                                                                                                                                                 |
| **Reporting**            | Dashboard: revenue, active customers, expiring soon, top content, recent sign-ups/orders; CSV exports; admin audit log.                                                                                                                                                                                                                                                      |

### 3.2 Non-functional

| Quality                | Target                                                                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Security**           | OWASP Top 10 covered; all access checks on the server; secrets only in environment variables.                                       |
| **Content protection** | Originals are never reachable from the browser; links expire in ≤5 minutes; each session gets a visible watermark tied to the user. |
| **Portability**        | Moving to a new host takes one `.env` change plus a data copy. No vendor-only features in the code.                                 |
| **Performance**        | API p95 < 300 ms; video starts < 3 s; static files and video segments served through a CDN in production.                           |
| **Scalability**        | The API is stateless, so it can scale by adding copies. Workers scale on their own.                                                 |
| **Reliability**        | Daily database backups (point-in-time recovery in production); webhooks processed only once; payment reconciliation job.            |
| **Maintainability**    | Typed end to end (Pydantic ↔ TypeScript types generated from OpenAPI); migrations versioned; tests on access rules and payments.    |

---

## 4. System architecture

### 4.1 System context

```mermaid
flowchart TB
    visitor["👥 Visitor / User<br/>phone · tablet · laptop"]
    admin["👤 Admin<br/>browser"]

    subgraph platform["Content Platform (our system)"]
        sys["Web app + API + workers"]
    end

    pg_gw["💳 Payment gateway<br/>Razorpay (Cashfree later)"]
    mail["✉️ Email service<br/>Mailpit locally · Resend/SES in prod"]
    cdn["🌐 CDN<br/>Cloudflare / CloudFront (prod)"]
    drm["🔐 DRM video provider<br/>(optional, later)"]

    visitor -->|HTTPS| sys
    admin -->|HTTPS| sys
    sys -->|create order · verify| pg_gw
    pg_gw -->|signed webhooks| sys
    sys -->|transactional email| mail
    cdn -->|cached public media & encrypted segments| visitor
    sys -.->|optional| drm
```

### 4.2 Containers

```mermaid
flowchart TB
    subgraph client["Browser"]
        spa["React 19 SPA<br/>MUI 9 · React Router 8 · TanStack Query 5<br/>public site · My Library · secure player · admin panel"]
    end

    subgraph edge["Edge"]
        proxy["Reverse proxy<br/>Caddy / Nginx<br/>HTTPS · gzip · security headers · rate limit"]
    end

    subgraph app["Application"]
        api["FastAPI API<br/>stateless · JWT auth · access checks<br/>OpenAPI docs"]
        worker["Worker (Celery)<br/>video → encrypted HLS (ffmpeg)<br/>PDF → page images (PyMuPDF)<br/>thumbnails · emails · expiry jobs"]
        beat["Scheduler (Celery beat)<br/>expiry reminders · reconciliation · cleanup"]
    end

    subgraph data["Data"]
        db[("PostgreSQL<br/>users · content · products<br/>entitlements · orders · CMS")]
        redis[("Redis<br/>job queue · cache · rate limits<br/>playback sessions · token denylist")]
        s3[("S3-compatible storage<br/>MinIO locally · S3/R2 in prod<br/>buckets: public · private-originals · protected-delivery")]
    end

    spa --> proxy --> api
    spa -->|direct upload via presigned PUT| s3
    spa -->|short-lived signed GET for segments/pages| s3
    api --> db
    api --> redis
    api -->|presign · read metadata| s3
    api -->|enqueue jobs| redis
    redis --> worker
    beat --> redis
    worker --> db
    worker --> s3
```

### 4.3 Why these pieces

| Piece                     | Why                                                                                                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **PostgreSQL**            | ACID transactions for orders and payments, strong constraints for access rules, JSONB for flexible content/settings, built-in full-text search. Available on every host. |
| **S3-compatible storage** | Large files stay out of the database. The same code works with MinIO (local), AWS S3, Cloudflare R2, DigitalOcean Spaces and Backblaze B2.                               |
| **Redis**                 | Job queue for heavy work (video transcoding), rate limiting, caching site settings, tracking live playback sessions.                                                     |
| **Worker**                | Transcoding a 1-hour video takes minutes, so it must never run inside an API request.                                                                                    |
| **Reverse proxy**         | HTTPS, security headers and request limits in one place, the same locally and in production.                                                                             |
| **CDN (production)**      | Serves public images and encrypted video segments close to Indian users and protects the origin.                                                                         |

---

## 5. Backend design — modular monolith

One FastAPI application split into **modules with clear boundaries**. Each module owns its tables and exposes a
service layer; other modules call that service and never touch its tables directly. This keeps the code easy to
split into separate services later if ever needed.

```mermaid
flowchart LR
    subgraph api["FastAPI application"]
        auth["auth<br/>sign-up · login · JWT · sessions"]
        users["users<br/>profiles · admin roles"]
        content["content<br/>items · courses · articles · prompts · exams · categories"]
        media["media<br/>uploads · processing · storage"]
        access["access ⭐<br/>visibility · entitlements · can_access()"]
        playback["playback<br/>video tokens · HLS keys · PDF pages"]
        commerce["commerce<br/>products · prices · coupons · orders"]
        payments["payments<br/>gateway adapters · webhooks"]
        cms["cms<br/>homepage · menu · theme · pages · settings"]
        notify["notifications<br/>email templates · reminders"]
        audit["audit<br/>admin action log"]
    end

    commerce --> payments
    payments -->|on paid| access
    playback --> access
    content --> media
    access --> notify
    commerce --> notify
    users --> audit
    content --> audit
    access --> audit
```

**Layers inside each module**

```
router.py     → HTTP layer (FastAPI routes, request/response Pydantic schemas)
service.py    → business rules (transactions, permission checks)
repository.py → database queries (SQLAlchemy 2, async)
models.py     → SQLAlchemy table models
schemas.py    → Pydantic models
tasks.py      → Celery tasks owned by the module (optional)
```

**Cross-cutting**: settings (`pydantic-settings` from `.env`), DB session dependency, current-user dependency,
`require_permission("content.write")` dependency, structured logging, error handlers, rate limiter.

---

## 6. The access model (heart of the system)

### 6.1 Concepts

| Concept          | Meaning                                                        | Example                                                                              |
| ---------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **Content item** | One piece of content                                           | A video lesson, a PDF, an article, a job post                                        |
| **Resource**     | Anything access can be attached to. Resources form a **tree**  | Section "Govt Exams" → Course "SSC CGL 2026" → Module "Maths" → Lesson "Percentages" |
| **Visibility**   | Default access level of a resource                             | `public`, `members`, `paid`, `hidden`                                                |
| **Preview**      | An item inside paid content that anyone may view               | First lesson of a course                                                             |
| **Product**      | What the user buys: one or more resources + price + validity   | "SSC CGL 2026 — 90 days — ₹999"                                                      |
| **Plan / price** | A product can have several validity options                    | 30 days ₹399 · 90 days ₹999 · 365 days ₹2,499                                        |
| **Entitlement**  | The record that a user may access a resource between two dates | user 42 · course SSC CGL · 1 Dec 2026 → 1 Mar 2027                                   |

### 6.2 Resource tree and inheritance

```mermaid
flowchart TB
    S1["Section: Govt Exams<br/>visibility = paid"] --> C1["Course: SSC CGL 2026"]
    S1 --> C2["Course: Banking PO"]
    C1 --> M1["Module: Maths"]
    C1 --> M2["Module: Reasoning"]
    M1 --> L1["Lesson 1 (video)<br/>preview = true"]
    M1 --> L2["Lesson 2 (video)"]
    M1 --> F1["Notes (PDF)"]
    S2["Section: Tech & AI articles<br/>visibility = public"] --> A1["Article"]
    S3["Section: Premium Jobs<br/>visibility = members"] --> J1["Job post"]
```

**Rule:** an entitlement on a resource gives access to **everything below it**. Buying "Govt Exams" (a whole
section) unlocks both courses. Buying "SSC CGL 2026" unlocks only that course. Content added later under a purchased
resource is unlocked automatically, which is what an "all-access" subscription needs.

The tree is stored with a **materialised path** (`path = '/sec-1/course-7/mod-3/'`), so the ancestors of any item
can be found with one indexed query.

### 6.3 The access decision — `can_access(user, resource)`

```mermaid
flowchart TD
    start(["Request to view resource R"]) --> pub{"R or ancestor<br/>hidden / unpublished?"}
    pub -->|yes| deny1["❌ 404 (admins: allowed)"]
    pub -->|no| admin{"User is admin with<br/>content.view?"}
    admin -->|yes| allow0["✅ allow"]
    admin -->|no| prev{"R is preview<br/>or visibility = public?"}
    prev -->|yes| allow1["✅ allow"]
    prev -->|no| login{"Logged in?"}
    login -->|no| deny2["🔒 401 → login"]
    login -->|yes| mem{"visibility = members?"}
    mem -->|yes| allow2["✅ allow"]
    mem -->|no, paid| ent{"Active entitlement on R<br/>or any ancestor?<br/>status = active AND<br/>starts_at ≤ now < expires_at"}
    ent -->|yes| allow3["✅ allow + return expires_at"]
    ent -->|no| deny3["💳 402 → show products that unlock R"]
```

Important points:

- **Expiry is checked live** on every request (`now < expires_at`). The site never relies on a background job to
  lock content, so access stops at the exact moment it expires, even if a job is late.
- The decision is computed in **one SQL query** (entitlements joined on the resource's ancestor path), and cached
  in Redis for 60 seconds per user and resource. The cache is cleared whenever an entitlement changes.
- The same function is used everywhere: lists ("🔒 / ✅ Owned / ⏳ Expires in 5 days" badges), detail pages,
  playback tokens, PDF page delivery and HLS key delivery.

### 6.4 Entitlement lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending: order created (paid product)
    [*] --> active: admin grant / free product
    pending --> active: payment verified
    pending --> cancelled: payment failed / abandoned
    active --> active: renewed / extended (expires_at moves later)
    active --> expired: now ≥ expires_at
    active --> revoked: admin revoke / full refund
    expired --> active: renewal purchase or admin extend
    revoked --> active: admin restore
    expired --> [*]
    cancelled --> [*]
```

**Renewal rule:** the new `expires_at` is `max(now, current expires_at) + validity`, so renewing early never loses
paid days.

**Fixed-date option:** a product can have a fixed end date instead of a duration (for example "valid until exam day,
15 Mar 2027").

---

## 7. Content protection — "view, never download"

### 7.1 Honest statement

> No website can make content 100 % impossible to capture: anything shown on a screen can be screen-recorded or
> photographed. The goal is: **(1) never hand out the original file, (2) make every link useless outside the
> buyer's session, (3) make leaks traceable to the account that leaked them.** Stronger protection (hardware DRM
> that blocks most screen recorders) can be added through a DRM provider without changing the rest of the system.

### 7.2 Protection per content type

| Content                 | Stored as (private)                 | Delivered as                                                                            | Protections                                                                                                                                                                                                                                            |
| ----------------------- | ----------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Video**               | Original MP4 in `private-originals` | **HLS, AES-128 encrypted**, several qualities (360p/720p/1080p) in `protected-delivery` | Encryption key served only by the API after `can_access`; playback token valid 5 min, bound to user + session; segment URLs signed and short-lived; moving watermark (email/phone) over the player; one active stream per account; no download button. |
| **PDF**                 | Original PDF in `private-originals` | **Page images** (WebP, ~1600 px) rendered by the worker                                 | The PDF file is never sent; pages loaded one at a time through signed URLs valid ≤2 min; watermark overlay with user email + date; no text selection, right-click or print shortcuts; page-request rate limit (stops scraping).                        |
| **Images (paid)**       | Original in `private-originals`     | Resized WebP through signed URLs                                                        | Watermark overlay; short-lived URLs.                                                                                                                                                                                                                   |
| **Articles (paid)**     | Text in PostgreSQL                  | Returned by the API only after `can_access`                                             | Not in the public HTML; copy/select limited.                                                                                                                                                                                                           |
| **Public media**        | `public` bucket                     | Direct CDN URL                                                                          | Thumbnails, logos, article covers: meant to be public.                                                                                                                                                                                                 |
| **Free resource files** | Original in `private-originals`     | Signed download URL (any signed-in user)                                                | Free courses are meant to be kept: download and print allowed.                                                                                                                                                                                         |

### 7.2a Free vs paid courses (the content rule)

| Course | Learner                    | Open | Download to device |                 Print                 | Save to account |
| ------ | -------------------------- | :--: | :----------------: | :-----------------------------------: | :-------------: |
| Free   | signed in                  |  ✅  |         ✅         | ✅ (PDF, documents, images, articles) |        —        |
| Paid   | has access                 |  ✅  |         —          |                   —                   |       ✅        |
| Paid   | no access (preview lesson) |  ✅  |         —          |                   —                   |        —        |
| Paid   | no access / access ended   |  —   |         —          |                   —                   |        —        |

"Save to my account" (paid) stores a pointer in `/me/downloads`, never a file on the device. Every open goes
through `can_access`, so saved lessons stop opening the moment the course duration ends and work again after
renewal. In the browser, paid lessons also block right-click, copy, drag and Ctrl/Cmd + P/S/U, and print CSS
replaces the page with a notice; these are deterrents, the server rules above are the protection.

### 7.3 Defence layers

```mermaid
flowchart LR
    L1["1 · Private storage<br/>originals never public"] --> L2["2 · Server access check<br/>can_access on every request"]
    L2 --> L3["3 · Short-lived tokens<br/>bound to user + session"]
    L3 --> L4["4 · Encryption<br/>AES-128 HLS, keys via API"]
    L4 --> L5["5 · Session limits<br/>max devices · 1 stream"]
    L5 --> L6["6 · Watermark<br/>user identity on screen"]
    L6 --> L7["7 · Monitoring<br/>unusual request patterns → alert / auto-lock"]
    L7 --> L8["8 · Optional DRM<br/>Widevine / FairPlay via provider"]
```

### 7.4 Video pipeline (upload → playable)

```mermaid
flowchart LR
    up["Admin uploads MP4<br/>(presigned PUT, multipart)"] --> orig[("private-originals")]
    orig --> job["Worker job<br/>ffmpeg"]
    job --> t1["Transcode<br/>360p · 720p · 1080p"]
    t1 --> t2["Segment to HLS<br/>(6 s segments)"]
    t2 --> t3["Encrypt segments<br/>AES-128, random key per video"]
    t3 --> out[("protected-delivery<br/>master.m3u8 + segments")]
    t3 --> key[("PostgreSQL<br/>key encrypted with master key")]
    job --> thumb["Thumbnail + duration"]
    out --> ready["Status: ready ✅"]
```

The video key is stored **encrypted** (envelope encryption with a master key from the environment). The playlist the
browser receives is generated per request: key URI = `/api/v1/playback/keys/{video}?t=<token>`, segment URLs signed.

**Pluggable video provider**: a `VideoProvider` interface (`SelfHostedHLS`, later `VdoCipher` / `BunnyStream` / `Mux`).
Switching to DRM means adding one adapter. Pages and access rules stay the same.

---

## 8. Key flows

### 8.1 Admin uploads content

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant SPA as React admin
    participant API as FastAPI
    participant S3 as Storage
    participant Q as Redis queue
    participant W as Worker
    participant DB as PostgreSQL

    Admin->>SPA: choose file + fill details
    SPA->>API: POST /admin/media/uploads (name, size, type)
    API->>API: check permission content.write, validate type/size
    API->>DB: insert media (status = uploading)
    API->>S3: create multipart upload, presign part URLs
    API-->>SPA: upload_id + presigned URLs
    SPA->>S3: PUT parts directly (progress bar)
    SPA->>API: POST /admin/media/{id}/complete
    API->>S3: complete multipart, verify size / magic bytes
    API->>DB: status = processing
    API->>Q: enqueue process_media(id)
    Q->>W: job
    W->>S3: read original → write HLS / page images / thumbnails
    W->>DB: status = ready, duration, pages, thumbnails
    SPA->>API: poll / SSE status
    API-->>SPA: ready ✅
    Admin->>SPA: attach to lesson, set visibility, publish
```

### 8.2 Purchase → access granted

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant SPA as React
    participant API as FastAPI
    participant DB as PostgreSQL
    participant RP as Razorpay

    User->>SPA: Buy "SSC CGL — 90 days"
    SPA->>API: POST /checkout/orders (price_id, coupon?)
    API->>DB: read price from DB (never from browser), apply coupon
    API->>DB: insert order (pending, amount_paise)
    API->>RP: create gateway order
    API-->>SPA: gateway order id + public key
    SPA->>RP: open checkout window
    User->>RP: pays (UPI / card / net banking)
    RP-->>SPA: payment_id + signature
    SPA->>API: POST /checkout/verify
    API->>API: verify HMAC signature (timing-safe)
    API->>RP: fetch payment: captured? amount matches?
    API->>DB: BEGIN · order = paid · payment row · entitlement (active, expires_at) · COMMIT
    API-->>SPA: success → My Library
    RP-)API: webhook payment.captured (safety net)
    API->>DB: webhook_events dedupe → already processed → no-op
```

If the user closes the browser mid-payment, the **webhook** completes the same function (`fulfil_order`), which is
idempotent. A **full refund** webhook moves the entitlement to `revoked`.

### 8.3 Watching a protected video

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant P as Player (hls.js)
    participant API as FastAPI
    participant R as Redis
    participant CDN as CDN / Storage

    User->>API: POST /playback/videos/{id}/session
    API->>API: can_access(user, lesson) → allowed, expires_at
    API->>R: register stream (user, device) — enforce 1 active stream
    API-->>P: playback token (5 min) + watermark text
    P->>API: GET /playback/videos/{id}/master.m3u8?t=token
    API-->>P: playlist with signed segment URLs + key URI
    P->>API: GET /playback/keys/{id}?t=token
    API->>API: validate token (user, session, video, not expired)
    API->>API: re-check entitlement still active
    API-->>P: 16-byte AES key (no-store)
    P->>CDN: GET encrypted segments (signed, short-lived)
    loop every 60 s
        P->>API: heartbeat (progress, refresh token)
        API->>API: re-check access → stop if expired / revoked
    end
```

### 8.4 Expiry and reminders

```mermaid
sequenceDiagram
    autonumber
    participant B as Scheduler (beat)
    participant W as Worker
    participant DB as PostgreSQL
    participant M as Email

    B->>W: daily 09:00 IST — send_expiry_reminders
    W->>DB: entitlements expiring in 7 days / 1 day, not yet reminded
    W->>M: "Your access ends on …, renew now"
    W->>DB: mark reminded
    B->>W: every 15 min — mark_expired
    W->>DB: status = expired where expires_at ≤ now
    W->>M: "Your access has ended — renew"
    Note over DB: Access is already blocked by the live check in can_access.<br/>This job only updates status for reports and emails.
```

---

## 9. Data model

All IDs are UUIDs, times are `timestamptz` in UTC (shown in IST in the UI), and money is stored as an **integer
in paise**.

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : assigned
    ROLES ||--o{ ROLE_PERMISSIONS : grants

    RESOURCES ||--o{ RESOURCES : "parent of"
    RESOURCES ||--o| CONTENT_ITEMS : "is (leaf)"
    CONTENT_ITEMS }o--o| MEDIA_ASSETS : uses
    CATEGORIES ||--o{ RESOURCES : classifies

    PRODUCTS ||--o{ PRODUCT_RESOURCES : bundles
    RESOURCES ||--o{ PRODUCT_RESOURCES : "included in"
    PRODUCTS ||--o{ PRICES : "sold at"

    USERS ||--o{ ORDERS : places
    PRICES ||--o{ ORDERS : "bought via"
    COUPONS |o--o{ ORDERS : discounts
    ORDERS ||--o{ PAYMENTS : "paid by"

    USERS ||--o{ ENTITLEMENTS : holds
    RESOURCES ||--o{ ENTITLEMENTS : "unlocked by"
    ORDERS |o--o{ ENTITLEMENTS : creates

    USERS ||--o{ PROGRESS : tracks
    CONTENT_ITEMS ||--o{ PROGRESS : "progress on"

    USERS {
        uuid id PK
        citext email UK
        text password_hash "argon2id"
        text full_name
        text phone
        bool email_verified
        bool is_active
        timestamptz created_at
    }
    SESSIONS {
        uuid id PK
        uuid user_id FK
        text refresh_token_hash
        text device_label
        inet ip
        timestamptz expires_at
        timestamptz revoked_at
    }
    ROLES {
        uuid id PK
        text name "owner, editor, support, finance"
    }
    RESOURCES {
        uuid id PK
        uuid parent_id FK
        text path "materialised path"
        text kind "section, course, module, item"
        text slug UK
        text title
        text visibility "public, members, paid, hidden"
        text status "draft, published, scheduled, archived"
        bool is_preview
        int sort_order
        timestamptz publish_at
    }
    CONTENT_ITEMS {
        uuid resource_id PK
        text type "video, pdf, article, image, job, link"
        jsonb body "type-specific fields"
        uuid media_asset_id FK
    }
    MEDIA_ASSETS {
        uuid id PK
        text kind "video, pdf, image"
        text original_key "private bucket key"
        text delivery_prefix "HLS or pages prefix"
        text status "uploading, processing, ready, failed"
        int duration_sec
        int page_count
        bytea enc_key "encrypted AES key"
    }
    PRODUCTS {
        uuid id PK
        text title
        text slug UK
        bool is_active
    }
    PRICES {
        uuid id PK
        uuid product_id FK
        int amount_paise
        int compare_at_paise
        int validity_days "null = fixed end date"
        timestamptz fixed_expires_at
        bool is_active
    }
    ORDERS {
        uuid id PK
        uuid user_id FK
        uuid price_id FK
        int amount_paise
        text status "pending, paid, failed, refunded"
        text gateway
        text gateway_order_id UK
    }
    PAYMENTS {
        uuid id PK
        uuid order_id FK
        text gateway_payment_id UK
        int amount_paise
        text status
        jsonb raw
    }
    ENTITLEMENTS {
        uuid id PK
        uuid user_id FK
        uuid resource_id FK
        uuid order_id FK
        text source "purchase, admin_grant, free"
        text status "pending, active, expired, revoked"
        timestamptz starts_at
        timestamptz expires_at
        uuid granted_by FK
    }
    PROGRESS {
        uuid user_id FK
        uuid content_item_id FK
        int position_sec
        bool completed
    }
```

**Supporting tables** (not drawn): `role_permissions`, `categories`, `coupons`, `webhook_events` (unique
`gateway + event_id` → idempotency), `site_settings` (JSONB, versioned), `pages` (legal pages), `homepage_sections`,
`menu_items`, `announcements`, `testimonials`, `newsletter_subscribers`, `contact_messages`, `notifications`,
`audit_log` (who, what, before/after, when, IP).

**Key indexes and constraints**

- `entitlements (user_id, resource_id, status, expires_at)`: the hot path for `can_access`.
- `resources (path text_pattern_ops)`: ancestor and descendant lookups.
- `CHECK (expires_at > starts_at)`, `CHECK (amount_paise >= 0)`.
- `UNIQUE (gateway, gateway_order_id)`, `UNIQUE (gateway, event_id)` on webhooks.
- Full-text `tsvector` index on resources (title + description) for search.

---

## 10. API design

REST, versioned under `/api/v1`, with OpenAPI generated automatically by FastAPI (`/docs`). Frontend TypeScript
types are **generated from OpenAPI** (`openapi-typescript`), so the frontend and backend can't drift apart.

| Group      | Examples                                                                                                                                                                     | Auth                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `auth`     | `POST /auth/register` · `/login` · `/refresh` · `/logout` · `/verify-email` · `/forgot-password` · `/reset-password`                                                         | public / cookie             |
| `site`     | `GET /site/config` (theme, menu, homepage, announcement) · `GET /pages/{slug}`                                                                                               | public                      |
| `catalog`  | `GET /resources?section=&category=&q=` · `GET /resources/{slug}` (with `access` state) · `GET /products/{slug}`                                                              | public, richer if logged in |
| `me`       | `GET /me` · `GET /me/library` (entitlements + expiry) · `GET /me/orders` · `PUT /me/progress` · `GET/DELETE /me/sessions`                                                    | user                        |
| `checkout` | `POST /checkout/orders` · `POST /checkout/verify` · `POST /checkout/coupons/validate`                                                                                        | user                        |
| `playback` | `POST /playback/videos/{id}/session` · `GET …/master.m3u8` · `GET /playback/keys/{id}` · `GET /playback/pdf/{id}/pages/{n}` · `POST /playback/heartbeat`                     | user + token                |
| `webhooks` | `POST /webhooks/razorpay` · `POST /webhooks/cashfree`                                                                                                                        | signature                   |
| `admin/*`  | `content`, `media`, `categories`, `products`, `prices`, `coupons`, `users`, `entitlements` (grant/extend/revoke), `orders`, `refunds`, `cms`, `settings`, `reports`, `audit` | admin + permission          |

**Conventions:** cursor pagination, `ETag` on site config, Problem-Details error format (RFC 9457), `Idempotency-Key`
header on checkout, rate limits per IP and per user.

---

## 11. Frontend architecture

### 11.1 Structure

One Vite app with **code-split route areas**, so the admin bundle is only downloaded by admins:

```mermaid
flowchart TB
    root["App shell<br/>ThemeProvider (MUI theme from /site/config)<br/>QueryClientProvider · AuthProvider · Router"]
    root --> pub["Public layout (visitors browse; actions ask to log in)<br/>/ · /courses (paid) · /free-resources · /courses/:slug · /exams · /prompts · /legal/:slug · /search"]
    root --> authr["Auth pages<br/>/login · /register · /verify · /reset"]
    root --> acc["Account layout 🔒 user<br/>/library · /learn/:slug · /downloads · /account/orders · /account/profile"]
    root --> adm["Admin layout 🔒 admin (lazy-loaded)<br/>/admin · courses (content + files + prices) · prompts · offers · users · orders · renewals · site · careers (exam calendar) · team · activity"]
```

### 11.2 Feature-based folders

```
frontend/src/
  app/            router, providers, theme factory (8 themes + custom, light/dark, WCAG contrast)
  api/            generated OpenAPI types, axios/fetch client, auth refresh interceptor
  features/
    auth/         pages, hooks (useLogin, useMe), guards
    catalog/      lists, cards (🔒 / ✅ Owned / ⏳ expires), product pages
    checkout/     Razorpay integration, gateway chooser
    library/      My Library, expiry countdown, renew button
    learning/     course player, protected viewer (watermark, no copy/print), My downloads, free downloads
    prompts/      Prompt studio (free AI prompts: copy, fill-in blanks, files, links)
    careers/      exam calendar with search and filters
    admin/        each admin screen as a sub-feature (MUI DataGrid, forms with react-hook-form + zod)
    cms/          homepage section renderer, menu, announcement bar
  components/     shared UI built on MUI
  lib/            utils, formatters (₹, IST dates)
```

### 11.3 State and data

| Kind of state                         | Tool                                                                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| Server data (lists, details, library) | **TanStack Query**: caching, background refresh, invalidation after mutations                |
| Auth (current user, access token)     | React context; access token **in memory only**, refresh token in `httpOnly` cookie           |
| Forms                                 | `react-hook-form` + `zod` (the same rules as the backend's Pydantic schemas)                 |
| Theme                                 | MUI `createTheme` built from `/site/config`, so admin theme changes apply without a redeploy |

### 11.4 SEO note

A Vite SPA renders in the browser, which is weaker for Google than the current Next.js site. Plan: **pre-render
public pages** (home, course pages, free resources, exam calendar, Prompt studio) at build time or on a schedule, and serve `sitemap.xml`, meta
tags and JSON-LD from the API. If SEO becomes critical, the public site can later move to SSR while admin and player
stay in the SPA. See [Open decisions](#18-open-decisions).

---

## 12. Security model

| Risk                         | Protection                                                                                                                                                                                                                                                        |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Stolen login**             | Argon2id password hashing; access JWT 15 min (memory only); refresh token 30 days, `httpOnly` + `Secure` + `SameSite=Strict` cookie, **rotated on every use** with reuse detection (reuse → revoke all sessions); email verification; login rate limit + lockout. |
| **Account sharing**          | Max active devices per account (e.g. 2, set by the admin); one video stream at a time; "logged-in devices" list; watermark shows the account on screen.                                                                                                           |
| **Fake payments**            | Price from the DB; HMAC signature verified (timing-safe); payment re-fetched from the gateway API; webhooks signature-checked and deduplicated; daily reconciliation against the gateway.                                                                         |
| **Access without paying**    | `can_access` on every protected endpoint; private buckets; short-lived user-bound tokens; HLS keys only via the API.                                                                                                                                              |
| **Admin abuse / mistakes**   | Permission-based roles; every admin action written to `audit_log` with before/after; can't remove the last owner; optional 2FA (TOTP) for admins.                                                                                                                 |
| **Seeing other users' data** | Every `me/*` query is filtered by the logged-in user ID in the repository layer; IDs are UUIDs (not guessable).                                                                                                                                                   |
| **Malicious uploads**        | Type allow-list, size limits, magic-byte check, uploads go to private storage, processing in an isolated worker.                                                                                                                                                  |
| **XSS / injection**          | React escaping; Markdown sanitised server-side (`bleach`/`nh3`); SQLAlchemy parameterised queries; strict Content-Security-Policy.                                                                                                                                |
| **Clickjacking, sniffing**   | `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, HSTS, Referrer-Policy, Permissions-Policy (set at the proxy).                                                                                                                                       |
| **CSRF**                     | Refresh cookie `SameSite=Strict` + used only on `/auth/refresh`; API calls use a Bearer token (not cookies).                                                                                                                                                      |
| **Secrets**                  | Only in `.env` / server secret manager; `.env` in `.gitignore`; separate keys for local, staging and production.                                                                                                                                                  |
| **Bots / spam**              | Rate limits (Redis), honeypot fields, optional Cloudflare Turnstile on sign-up and contact.                                                                                                                                                                       |

---

## 13. Local development environment

Everything runs with **one command**: `docker compose up`.

```mermaid
flowchart LR
    subgraph pc["Your Windows PC — Docker Desktop"]
        fe["frontend<br/>Vite dev server :5173"]
        be["api<br/>FastAPI + uvicorn --reload :8000"]
        wk["worker<br/>Celery + ffmpeg + PyMuPDF"]
        bt["beat<br/>Celery scheduler"]
        pg[("postgres :5432")]
        rd[("redis :6379")]
        mn[("minio :9000<br/>console :9001")]
        mp["mailpit :8025<br/>catches all emails"]
    end
    dev["Browser"] --> fe
    fe --> be
    be --> pg & rd & mn
    be --> mp
    wk --> pg & rd & mn
    bt --> rd
```

| Service          | Local         | Purpose                                                     |
| ---------------- | ------------- | ----------------------------------------------------------- |
| `postgres`       | PostgreSQL 17 | Main database                                               |
| `redis`          | Redis 7       | Queue, cache, rate limits                                   |
| `minio`          | MinIO         | S3-compatible storage (3 buckets created on start)          |
| `mailpit`        | Mailpit       | Shows every email in a web inbox, so nothing is really sent |
| `api`            | FastAPI       | Hot reload                                                  |
| `worker`, `beat` | Celery        | Media processing, scheduled jobs                            |
| `frontend`       | Vite          | Hot reload; proxies `/api` to the backend                   |

**Payments locally:** Razorpay **Test Mode** keys. Webhooks reach your PC through a tunnel (`cloudflared` or `ngrok`).

**Prerequisite:** install **Docker Desktop** (not installed yet). Node 24 and Python 3.12 are already installed for
editor tooling and tests.

---

## 14. Moving to a paid server

### 14.1 Why it will be easy

1. The **same Docker images** run locally and on the server.
2. **All settings come from `.env`**: `DATABASE_URL`, `REDIS_URL`, `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`,
   `S3_BUCKET_*`, `JWT_SECRET`, `MASTER_KEY`, `RAZORPAY_*`, `SMTP_*`, `SITE_URL`, `CDN_URL`.
3. The **database schema** is rebuilt anywhere with `alembic upgrade head`.
4. **Storage** uses only the S3 API, so MinIO → AWS S3 / Cloudflare R2 / DO Spaces is an endpoint and key change.
5. **Data move:** `pg_dump` → `pg_restore` for the database, and `rclone sync` for files.

### 14.2 Two production options

**Option A — one VPS (cheapest start, e.g. DigitalOcean / Hetzner / AWS Lightsail / Hostinger VPS, 4 vCPU / 8 GB)**

```mermaid
flowchart LR
    u["Users"] --> cf["Cloudflare<br/>DNS · CDN · WAF"]
    cf --> vps
    subgraph vps["VPS — docker compose (prod profile)"]
        caddy["Caddy<br/>auto HTTPS"] --> web["frontend (static build)"]
        caddy --> api2["api ×2"]
        api2 --> pg2[("postgres")]
        api2 --> rd2[("redis")]
        wk2["worker"] --> pg2
        wk2 --> rd2
    end
    api2 --> r2[("Cloudflare R2 / S3<br/>media storage")]
    wk2 --> r2
    cf --> r2
    pg2 -.->|nightly pg_dump| bk[("off-site backup")]
```

**Option B — managed services (less maintenance, scales further)**

```mermaid
flowchart LR
    u["Users"] --> cdn["CDN<br/>CloudFront / Cloudflare"]
    cdn --> fe["Static frontend<br/>S3 / R2 / Cloudflare Pages"]
    cdn --> lb["Load balancer"]
    lb --> api3["API containers<br/>ECS / DO App Platform / Cloud Run"]
    api3 --> rds[("Managed PostgreSQL<br/>RDS / DO / Neon")]
    api3 --> ec[("Managed Redis")]
    wk3["Worker containers"] --> rds
    wk3 --> ec
    api3 --> s3[("S3 / R2")]
    wk3 --> s3
    cdn --> s3
```

**Recommendation:** start with **Option A** (≈ ₹1,500–3,500/month for the VPS, with media on R2, which has no
download/egress fees and so suits video). Move to Option B when traffic needs it. **No code change is required
for either move.**

### 14.3 Go-live checklist (summary)

Domain + DNS on Cloudflare → HTTPS → production `.env` with new secrets → `alembic upgrade head` → create buckets +
CORS rules → copy data → Razorpay live keys + webhook URL → email sender (Resend/SES) with SPF/DKIM → backups +
restore test → uptime monitoring → ₹1 live purchase + refund test.

---

## 15. Repository structure

```
content-platform/
├── ARCHITECTURE.md            ← this document
├── docker-compose.yml         ← local stack
├── docker-compose.prod.yml    ← production overrides
├── .env.example               ← every variable, no real values
├── Makefile / tasks.ps1       ← up, down, migrate, seed, test, lint
├── backend/
│   ├── Dockerfile
│   ├── pyproject.toml
│   ├── alembic/               ← migrations
│   ├── app/
│   │   ├── main.py            ← FastAPI app, routers, middleware
│   │   ├── core/              ← config, db, security, deps, logging, errors
│   │   ├── modules/
│   │   │   ├── auth/  users/  content/  media/  access/  playback/
│   │   │   ├── commerce/  payments/ (gateways/razorpay.py, cashfree.py)
│   │   │   └── cms/  notifications/  audit/
│   │   └── worker/            ← Celery app, beat schedule
│   └── tests/                 ← pytest: access rules, payments, webhooks, auth
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.ts
│   └── src/  (see §11.2)
└── infra/
    ├── caddy/Caddyfile
    ├── minio/init-buckets.sh
    └── scripts/ backup.sh, restore.sh, migrate-storage.sh
```

---

## 16. Operations: background jobs, logs, backups

| Job                  | Schedule        | Purpose                                                        |
| -------------------- | --------------- | -------------------------------------------------------------- |
| `process_media`      | on upload       | Transcode video → encrypted HLS; PDF → page images; thumbnails |
| `send_email`         | on event        | Verification, receipts, reminders                              |
| `expiry_reminders`   | daily 09:00 IST | 7-day and 1-day warnings                                       |
| `mark_expired`       | every 15 min    | Status update + "access ended" email                           |
| `reconcile_payments` | hourly          | Pending orders vs gateway, fixes missed webhooks               |
| `cleanup_uploads`    | daily           | Remove abandoned multipart uploads                             |
| `publish_scheduled`  | every 5 min     | Publish content whose `publish_at` has passed                  |

**Logging & monitoring:** structured JSON logs with request ID; error tracking with Sentry (frontend + backend);
uptime check on `/healthz`; metrics for queue length, transcoding failures, payment failures and 4xx/5xx rates.

**Backups:** local: nightly `pg_dump` to a folder. Production: managed point-in-time recovery or nightly dump to
off-site storage; storage bucket versioning; **monthly restore test**.

---

## 17. Delivery roadmap

| Phase                        | Scope                                                                                                                                        | Result                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **0 · Foundation**           | Repo, Docker Compose, FastAPI skeleton, Vite + MUI skeleton, Alembic, CI lint/tests                                                          | `docker compose up` shows a hello page backed by the API |
| **1 · Accounts & roles**     | Sign-up/login/refresh, email verify (Mailpit), roles & permissions, admin shell                                                              | Admin and user can log in                                |
| **2 · Content & CMS**        | Resource tree, categories, courses with any-format uploads and prices, Prompt studio, exam calendar, site settings, themes, homepage/menu    | Admin builds the public site from the panel              |
| **3 · Access & commerce**    | Visibility, products/prices, `can_access`, Razorpay test checkout, webhooks, entitlements with expiry, My Library, admin grant/extend/revoke | Users buy time-limited access                            |
| **4 · Secure viewing**       | Video pipeline (encrypted HLS), secure player, PDF page viewer, watermark, session/device limits                                             | Paid content viewable, not downloadable                  |
| **5 · Engagement & reports** | Reminders, renewals, coupons, dashboard, exports, audit log, new-video popup, newsletter, testimonials                                       | Feature parity with the handbook + new features          |
| **6 · Hardening & launch**   | Security review, load test, SEO pre-rendering, backups, deploy to VPS, live payments                                                         | Public launch                                            |

---

## 18. Open decisions

| #   | Decision                                     | Options                                                               | Recommendation                                                                                |
| --- | -------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1   | Video protection level                       | Self-hosted AES-128 HLS · DRM provider (e.g. VdoCipher, Bunny Stream) | Start self-hosted; keep the `VideoProvider` interface ready for DRM if leaks become a problem |
| 2   | Max devices per account                      | 1 · 2 · 3                                                             | 2 devices, 1 stream at a time (admin can change it)                                           |
| 3   | SEO for public pages                         | SPA + pre-render · SSR for public site later                          | Pre-render first                                                                              |
| 4   | Subscriptions (auto-renew)                   | One-time time-limited purchases only · also recurring subscriptions   | One-time first; Razorpay Subscriptions later                                                  |
| 5   | Migrate data from the current Supabase site? | Fresh start · import users/courses/orders                             | Decide before Phase 3 (import script is ~1–2 days of work)                                    |
| 6   | Production host                              | Single VPS · managed cloud                                            | Single VPS + Cloudflare R2                                                                    |
| 7   | GST invoices                                 | Not needed · auto-generated PDF invoices                              | Confirm with your accountant                                                                  |

---

_End of document — version 0.1 (2 December 2026). Next step: review §6 (access model) and §18 (open decisions),
then approve Phase 0._
