# Login and sign-up

How people create an account and log in: with **email + password** or with **Google (Gmail)**. This document
covers the screens, the rules, the backend flows and the staff accounts that exist from day one.

> Related: [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) §6 (authentication), §7 (roles) and §8 (encryption);
> [frontend/src/features/auth/FEATURE.md](frontend/src/features/auth/FEATURE.md) (the login and sign-up screens).

> The real staff emails and passwords are **not** in this file. They live only in `backend/.env`, which git ignores
> (§9.3).

---

## Contents

1. [Ways in](#1-ways-in)
2. [Overview](#2-overview)
3. [Sign up with email and password](#3-sign-up-with-email-and-password)
4. [Sign up or log in with Google](#4-sign-up-or-log-in-with-google)
5. [Log in with email and password](#5-log-in-with-email-and-password)
6. [One person, both methods](#6-one-person-both-methods)
7. [Rules and messages](#7-rules-and-messages)
8. [API endpoints](#8-api-endpoints)
9. [Staff accounts (admin and co-admins)](#9-staff-accounts-admin-and-co-admins)
10. [Screens: what changes in the frontend](#10-screens-what-changes-in-the-frontend)
11. [Before launch](#11-before-launch)

---

## 1. Ways in

|             | Email + password                                                                    | Google (Gmail)                                                                      |
| ----------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **Sign up** | `/register`: name, email, mobile, password, accept terms → verification email       | "Continue with Google" → choose a Google account → `/welcome` for mobile and goals  |
| **Log in**  | `/login`: email + password                                                          | "Continue with Google" → choose a Google account → signed in                        |
| **Result**  | The same account, the same session rules, the same device limit, the same next page | The same account, the same session rules, the same device limit, the same next page |

There is **one "Continue with Google" button** on both pages. It signs up a new person and logs in an existing one;
the person does not need to know which.

---

## 2. Overview

```mermaid
flowchart TD
    start([Visitor]) --> choice{How?}
    choice -->|Email + password| form["/register or /login form"]
    choice -->|Continue with Google| google["Google account chooser"]

    form -->|sign up| create["Create account<br/>password hashed with Argon2id"]
    form -->|log in| check["Check email + password"]
    google --> verify["Backend verifies Google's id_token"]
    verify --> known{Account exists?}
    known -->|yes| link["Log in (link Google if not linked yet, §6)"]
    known -->|no| createG["Create account<br/>(no password, email already verified)"]

    create --> session
    check -->|correct| restricted{Restricted by admin?}
    check -->|wrong| err["'Incorrect email or password.'"]
    link --> restricted
    createG --> session
    restricted -->|no| staff{Staff account?}
    restricted -->|yes| blocked["'This account has been restricted by the admin…'"]
    staff -->|yes| totp["Enter 2FA code"] --> session
    staff -->|no| session["Session created<br/>access token in memory + refresh cookie"]

    session --> onboard{Mobile and goals done?}
    onboard -->|no| welcome["/welcome"]
    onboard -->|yes| next["Back to the page they came from<br/>(or the homepage)"]
```

---

## 3. Sign up with email and password

**Form fields (`/register`):** full name · email · mobile (`+91 XXXXX XXXXX`) · password · confirm password ·
"I accept the Terms and Privacy Policy" · optional invite code (`?ref=CODE` in the link).

```mermaid
sequenceDiagram
    autonumber
    actor U as Person
    participant SPA as Website
    participant API as Flask API
    participant DB as PostgreSQL
    participant M as Email

    U->>SPA: fill the sign-up form
    SPA->>SPA: check the form (password rules, mobile format, terms)
    SPA->>API: POST /api/v1/auth/register
    API->>API: same checks again, refuse disposable email domains
    API->>DB: email already used? (blind index lookup)
    alt email already used
        API-->>SPA: 409 "An account with this email already exists."
    else new email
        API->>API: hash password (Argon2id + pepper), encrypt email/phone/name (AES-256-GCM)
        API->>DB: insert user, needs_onboarding = true
        API->>M: send verification link (one use, 24 h)
        API-->>SPA: { user, accessToken } + refresh cookie
        SPA->>U: go to /welcome (goals)
    end
```

- The person is **signed in straight away**; the email can be verified later. Until it is verified, Google cannot
  be linked to the account automatically (§6) and the account page shows "Verify your email".
- Mobile number is checked for format only at launch (no SMS code).

---

## 4. Sign up or log in with Google

Uses the **OpenID Connect Authorization Code flow with PKCE**, done by the backend. The browser never sees a Google
token. Full sequence: [BACKEND_ARCHITECTURE.md §6.2](BACKEND_ARCHITECTURE.md#62-sign-in-with-google-openid-connect-authorization-code--pkce).

```mermaid
sequenceDiagram
    autonumber
    actor U as Person
    participant SPA as Website
    participant API as Flask API
    participant G as Google

    U->>SPA: "Continue with Google"
    SPA->>API: GET /api/v1/auth/google/start?next=/courses
    API-->>U: redirect to Google (scope: openid email profile)
    U->>G: choose account, allow
    G-->>API: callback with a one-time code
    API->>G: exchange code (+ PKCE verifier, client secret)
    G-->>API: id_token
    API->>API: verify id_token (signature, issuer, audience, expiry, nonce, email_verified)
    API->>API: find, link or create the account (§6)
    API-->>SPA: redirect to /auth/complete?next=/courses + refresh cookie
    SPA->>API: POST /api/v1/auth/refresh
    API-->>SPA: { user, accessToken }
    SPA->>U: /welcome (new person) or the "next" page
```

- **What we take from Google:** Google's account id (`sub`), email, name, profile photo. Nothing else, and no access
  to Gmail, Drive or contacts.
- **What Google does not give us:** the mobile number and goals, so a new Google user finishes `/welcome` once.
- A Google-only account has **no password**. The person can add one later in Account → Security ("Set a password").

### 4.1 Setting up Google sign-in

The button works only with your own **OAuth client**; nobody else can create it for you. Once per environment:

1. Open <https://console.cloud.google.com>, create (or choose) a project.
2. **Google Auth Platform → Branding / Audience**: app name, support email, audience **External**. While the app is
   in "Testing", add every Gmail address that may sign in under **Test users**, or publish the app.
3. **Clients → Create client → Web application**. Under **Authorized redirect URIs** add exactly:
   - local: `http://localhost:5173/api/v1/auth/google/callback`
   - production: `https://<domain>/api/v1/auth/google/callback`
4. Copy the client id and secret into `backend/.env` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`). The redirect URI
   is made from `SITE_URL` unless `GOOGLE_REDIRECT_URI` is set. Never commit them.
5. In `backend/`: `flask check-google` asks Google whether it accepts them. Then restart the backend.

Open the website at the same address as in `SITE_URL` (`localhost`, not `127.0.0.1`): the browser keeps a cookie
for the sign-in, and it belongs to one address.

| What you see                    | Reason                                                                       |
| ------------------------------- | ---------------------------------------------------------------------------- |
| "Google sign-in is not set up…" | `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET` is empty; restart after editing |
| Google: `redirect_uri_mismatch` | The address in step 3 differs (http/https, port, slash at the end)           |
| Google: `invalid_client`        | Wrong id or secret                                                           |
| Google: "access blocked" / 403  | The app is in Testing and this Gmail is not a test user                      |

---

## 5. Log in with email and password

```mermaid
sequenceDiagram
    autonumber
    actor U as Person
    participant SPA as Website
    participant API as Flask API
    participant DB as PostgreSQL

    U->>SPA: email + password
    SPA->>API: POST /api/v1/auth/login
    API->>API: rate limit (per IP and per account)
    API->>DB: find user by email (blind index)
    API->>API: verify Argon2id hash (a dummy hash is checked when the email is unknown, so timing is equal)
    alt wrong email or wrong password
        API-->>SPA: 401 "Incorrect email or password."
    else restricted account
        API-->>SPA: 403 "This account has been restricted by the admin…"
    else staff account
        API-->>SPA: 200 { twoFactorRequired: true, challengeId }
        U->>SPA: 6-digit code from the authenticator app
        SPA->>API: POST /api/v1/auth/2fa/verify
        API-->>SPA: { user, accessToken } + refresh cookie
    else learner
        API-->>SPA: { user, accessToken } + refresh cookie
    end
```

- The password is **encrypted in the browser** before it is sent (every form that has one), so it is not readable in
  the Network tab or in logs. Details: [backend/docs/api/auth.md](backend/docs/api/auth.md). HTTPS is still needed.
- Password fields have an **eye button** to show what was typed.
- After **3 failed attempts** a Cloudflare Turnstile check appears; after **10 in 15 minutes** the account is
  locked for 15 minutes and the owner gets an email.
- **Forgot password:** `/forgot-password` → email with a one-use link (**1 hour**) → `/reset-password` → every
  session of that account is signed out.
- A Google-only account that tries email + password gets the same "Incorrect email or password." (no hint that the
  account exists); "Forgot password" lets them set one.

### 5.1 Setting up email (reset links, email confirmation, renewal reminders)

All emails are sent from the site's Gmail address (`EMAIL_FROM` in `.env`). Gmail refuses the normal password for programs; it needs an
**app password**:

1. Log in to that Gmail account and turn on **2-Step Verification**: <https://myaccount.google.com/security>.
2. Open <https://myaccount.google.com/apppasswords>, type a name (e.g. "Website") and press **Create**.
3. Put the 16 letters into `backend/.env` as `SMTP_PASSWORD='xxxx xxxx xxxx xxxx'` (never in this file).
4. In `backend/`: `flask check-email --to you@example.com`, then restart the backend.

Until then "Forgot password" says that emails are not set up. Links in emails start with `SITE_URL`: with
`http://localhost:5173` they open only on this computer, so set the real address on the live server. Gmail allows
about 500 emails a day.

---

## 6. One person, both methods

A person can have a password, Google, or both, on **one** account. Accounts are matched to Google by Google's id
(`sub`), never by email alone.

| When someone uses "Continue with Google" and…                           | What happens                                                                                  |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| this Google account is already linked                                   | Logged in                                                                                     |
| an account with the same email exists and its email **is verified**     | Google is linked to it and they are logged in; an email tells them "Google sign-in was added" |
| an account with the same email exists but its email **is not verified** | Not linked. They must log in with the password once (or reset it); then Google is linked      |
| no account has this email                                               | A new account is created (§4)                                                                 |
| the account is restricted                                               | Refused with the restricted message                                                           |

The "not verified" rule stops someone from signing up first with another person's Gmail address and then taking
over their account when they arrive with Google.

Removing the last way in (for example unlinking Google from an account with no password) is refused.

---

## 7. Rules and messages

| Rule                                                                                  | Where checked |
| ------------------------------------------------------------------------------------- | ------------- |
| Email is case-insensitive and trimmed; one account per email                          | Form + API    |
| Password: at least 8 characters, one lowercase, one uppercase, one number             | Form + API    |
| Password is also refused if it appears in known breach lists (k-anonymity check)      | API           |
| Mobile: Indian numbers only, saved as `+91 XXXXX XXXXX`                               | Form + API    |
| Terms and Privacy must be accepted to sign up                                         | Form + API    |
| Wrong email and wrong password give the **same** message                              | API           |
| Restriction is checked **after** the password is correct                              | API           |
| At most **2 signed-in devices** per learner; a third login asks which one to sign out | API           |
| `next` after login must be a page on this site (no redirects to other sites)          | Website + API |
| Staff (admin and co-admins) must pass 2FA; their sessions last 12 hours               | API           |

| Situation                   | Message shown                                              |
| --------------------------- | ---------------------------------------------------------- |
| Wrong email or password     | Incorrect email or password.                               |
| Email already registered    | An account with this email already exists. Log in instead? |
| Account restricted          | This account has been restricted by the admin…             |
| Too many attempts           | Too many attempts. Try again in 15 minutes.                |
| Google refused or cancelled | Google sign-in was cancelled. Try again or use your email. |
| Google email not verified   | Your Google email is not verified. Use email and password. |

---

## 8. API endpoints

| Method | Path                           | Purpose                                               |
| ------ | ------------------------------ | ----------------------------------------------------- |
| POST   | `/api/v1/auth/register`        | Sign up with email + password                         |
| POST   | `/api/v1/auth/login`           | Log in with email + password                          |
| POST   | `/api/v1/auth/2fa/verify`      | Second step for staff                                 |
| GET    | `/api/v1/auth/password-key`    | Key to encrypt a password with (§5)                   |
| GET    | `/api/v1/auth/google/start`    | Start "Continue with Google" (`?next=`)               |
| GET    | `/api/v1/auth/google/callback` | Google returns here                                   |
| POST   | `/api/v1/auth/refresh`         | New access token from the refresh cookie (rotates it) |
| POST   | `/api/v1/auth/logout`          | Sign out this device                                  |
| POST   | `/api/v1/auth/verify-email`    | Confirm the email link                                |
| POST   | `/api/v1/auth/forgot-password` | Send a reset link (always answers "If it exists…")    |
| POST   | `/api/v1/auth/reset-password`  | Set a new password with the link                      |
| POST   | `/api/v1/me/password`          | Change or set a password while signed in              |

All of them return `{ user, accessToken }` on success where a session is created, which is what the frontend already
expects.

---

## 9. Staff accounts (admin and co-admins)

### 9.1 Accounts

Use these accounts **for now, in every environment** (local, testing, demo) until launch.

| Role                      | Email                         | Password       | Google sign-in  |
| ------------------------- | ----------------------------- | -------------- | --------------- |
| **Admin** (`owner`)       | `SEED_ADMIN_EMAIL`            | in `.env` only | Yes, same Gmail |
| **Co-admin** (`co_admin`) | `SEED_COADMIN_1_EMAIL`        | in `.env` only | Yes, same Gmail |
| **Co-admin** (`co_admin`) | `SEED_COADMIN_2_EMAIL`        | in `.env` only | Yes, same Gmail |

> Every password must meet the rule in §7. The seed script skips the strength check, so choose strong ones in `.env`.

**What each role can do** (full list in [BACKEND_ARCHITECTURE.md §7](BACKEND_ARCHITECTURE.md#7-authorisation-roles-and-permissions)):

- **Admin:** everything, including offers, refunds, staff roles and restricting accounts.
- **Co-admin:** paid courses (with files and prices), free resources, Prompt studio, exam calendar, the whole site,
  learner access, users and orders (view), Excel export. Not offers, refunds, staff or restrictions.

### 9.2 How they are created

```mermaid
flowchart LR
    env[".env (not committed)<br/>SEED_ADMIN_EMAIL / _PASSWORD<br/>SEED_COADMIN_1_EMAIL / _PASSWORD<br/>SEED_COADMIN_2_EMAIL / _PASSWORD"] --> seed["flask seed-staff<br/>(scripts/seed_staff.py)"]
    seed --> hash["Argon2id hash<br/>email/name encrypted"]
    hash --> db[("users + user_roles<br/>email_verified = true")]
    db --> first["First login → set up 2FA<br/>(authenticator app)"]
```

- The script reads the emails and passwords from **environment variables**, never from code. It is safe to run
  twice: an existing account keeps its password and only gets its role checked.
- The database stores **only the Argon2id hash**, never the password itself.
- The emails are marked **verified**, so each person can also use "Continue with Google" with the same Gmail: the
  first time, Google is linked to the staff account (§6).
- Staff still need the **2FA code** after either method.

`.env` entries (local; copy into `.env`, which git ignores):

```dotenv
SEED_ADMIN_EMAIL=name@example.com
SEED_ADMIN_PASSWORD=choose-a-strong-password
SEED_COADMIN_1_EMAIL=name@example.com
SEED_COADMIN_1_PASSWORD=choose-a-strong-password
SEED_COADMIN_2_EMAIL=name@example.com
SEED_COADMIN_2_PASSWORD=choose-a-strong-password
```

In production these come from the secret store (`*_FILE`), like every other secret.

### 9.3 Keeping these passwords safe

- Real emails and passwords go in `backend/.env` only, never in this file or any other committed file.
- Change all three passwords **before launch** (Account → Security). The seed script never resets a password that
  was changed.
- Each person keeps their own password; do not share one account between people, so the audit log shows who did
  what.
- The demo accounts `admin@demo.in`, `coadmin@demo.in`, `student@demo.in` and `member@demo.in` exist only in the
  throw-away test API (`backend/e2e_server.py`) used by the frontend tests. They are not created on the real
  backend.

---

## 10. Screens: what changes in the frontend

Built (frontend `src/features/auth`):

1. A **"Continue with Google"** button on `/login` and `/register` (above the form, with an "or" divider). It is a
   plain link to `/api/v1/auth/google/start?next=<next>`.
2. A **`/auth/complete`** page that calls `/auth/refresh`, then goes to `/welcome` or `next` (shows a loader).
3. A **2FA step** on `/login` for staff (6-digit code), plus `/forgot-password`, `/reset-password` and
   `/verify-email` pages. Google errors (`/login?error=…`) show the messages in §7.

---

## 11. Before launch

- [ ] Google OAuth client created in Google Cloud Console (production redirect URI
      `https://<domain>/api/v1/auth/google/callback`); consent screen published with app name, logo, privacy link.
- [ ] Separate Google OAuth client for local development (`http://localhost:5173/api/v1/auth/google/callback`).
- [ ] Email sending set up (verification and reset emails arrive, not in spam).
- [ ] All three staff passwords changed; each one meets §7.
- [ ] 2FA set up on all three staff accounts; recovery codes stored safely.
- [ ] Login tested: email sign-up, email login, Google sign-up, Google login, linking, wrong password, restricted
      account, forgot password, device limit, staff 2FA.
- [ ] Rate limits and Turnstile checked on `/auth/*`.
