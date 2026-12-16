# auth: sign-up, login, sessions

Code: `app/modules/auth/`. Rules for people: [LOGIN.md](../../../LOGIN.md).

## Endpoints

| Method | Path                          | Body                                                                 | Returns                                                  |
| ------ | ----------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------- |
| POST   | `/auth/register`              | `{ name, email, phone, password, referralCode?, acceptTerms }`       | 201 `{ user, accessToken }` + refresh cookie             |
| POST   | `/auth/login`                 | `{ email, password }`                                                | `{ user, accessToken }` + cookie, or `{ twoFactorRequired: true, challengeId }` for staff with 2FA |
| POST   | `/auth/2fa/verify`            | `{ challengeId, code }` (6-digit code or a recovery code)            | `{ user, accessToken }` + cookie                         |
| POST   | `/auth/refresh`               | — (cookie)                                                           | `{ user, accessToken }` + new cookie; 401 if no session  |
| POST   | `/auth/logout`                | — (cookie)                                                           | `{ ok }`, cookie cleared                                 |
| POST   | `/auth/verify-email`          | `{ token }`                                                          | `{ ok }`                                                 |
| GET    | `/auth/password-key`          | —                                                                    | `{ publicKey, challenge }` for sealing a password (below)      |
| POST   | `/auth/forgot-password`       | `{ email }`                                                          | always `{ ok, message }` (does not reveal accounts); link: one use, 1 hour. `503 email_not_configured` without an email login |
| POST   | `/auth/reset-password`        | `{ token, password }`                                                | `{ ok }`; every session of the account is signed out     |
| GET    | `/auth/google/start?next=/x`  | —                                                                    | 302 to Google                                            |
| GET    | `/auth/google/callback`       | (from Google)                                                        | 302 to `/auth/complete?next=/x` + cookie (new accounts: `next=/welcome?next=/x`), or `/login?error=<code>` |

`user` is the `User` type: `{ id, name, email, phone, adminRole, permissions, profile, createdAt }`.

## Rules

- **Password:** 8–128 characters with a lowercase letter, an uppercase letter and a number (same as the form).
  Hashed with **Argon2id** (64 MiB, 3 passes) plus an optional pepper; rehashed when parameters rise.
- **Email:** case-insensitive, one account per email, disposable domains refused. Stored **encrypted**
  (AES-256-GCM) with an HMAC blind index for lookup. Verification link: one use, 24 h.
- **Mobile:** Indian numbers only, saved as `+91 XXXXX XXXXX`.
- **Login errors:** wrong email and wrong password give the same `401 "Incorrect email or password."`; a
  restricted account gets `403` only **after** the correct password. 10 failures lock the account for 15 minutes.
- **Sessions:** access token = JWT signed with **Ed25519**, 15 minutes, carries `sub`, `sid`, `ver`. Refresh
  token = 256 random bits in an `HttpOnly; SameSite=Strict` cookie (`__Host-rt` with HTTPS), stored as a SHA-256
  hash, **rotated on every use**. A used token presented again (after a 10-second grace for parallel tabs)
  **revokes the session**. Learners: 30 days, at most **2 devices** (the least recently used is signed out).
  Staff: 12 hours.
- Every request re-checks the session, the account status and `ver` (bumped by role changes, restriction and
  password reset), so those take effect immediately.
- **Sealed passwords:** the website never sends a typed password as readable text, so it does not show in the
  browser's Network tab, HAR files, proxies or request logs. It fetches `/auth/password-key`, encrypts the password
  fields (P-256 ECDH → HKDF-SHA256 → AES-256-GCM, a new key pair each time) and sends
  `sealed: { key, iv, data }` in place of `password`, `currentPassword` and `newPassword`. A challenge works once
  and for 5 minutes, so a copied request cannot be sent again. Used by register, login, reset-password,
  `PATCH /me`, `/me/password` and `DELETE /me` (`app/core/sealed.py`). Plain fields are still accepted for scripts
  and tests. **This does not replace HTTPS**, which production needs in any case.
- **Google:** OpenID Connect Authorization Code + **PKCE**, done on the server; `state` and `nonce` are one-use
  (10 minutes). The `id_token` is checked against Google's keys, issuer, audience, expiry, nonce and
  `email_verified`. Accounts are matched by Google's `sub`. Linking to an existing email account happens only
  if that email is verified (otherwise `/login?error=link_requires_password`; logging in with the password in the
  same browser within a few minutes then connects Google and marks the email verified). The sign-in must finish in
  the browser that started it (`g_state` cookie). `flask check-google` asks Google whether the id and secret in
  `.env` are accepted and prints the redirect URI to register.
- **Staff 2FA:** TOTP (RFC 6238) set up from `/me/2fa/*`; required by the login once enabled.
- **CSRF:** the refresh cookie is `SameSite=Strict` and `/auth/refresh` and `/auth/logout` also check `Origin`.
- **Rate limits:** register 10/h, login 20/min, forgot 5/h, reset 10/h, 2FA 10/min (per IP).

## Login error codes (`/login?error=`)

`google_not_configured`, `google_cancelled`, `google_expired`, `google_failed`, `google_email_unverified`, `link_requires_password`,
`restricted`. Token or key problems are written to the server log (`google_failed` in the browser).
