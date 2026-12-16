# Feature: auth

Sign-up, log-in, session restore, log-out, and the route guards that protect the rest of the app.

> **Status:** connected to `/api/v1/auth/*` (email + password, Google, two-step codes, email
> verification and password reset). Pages, guards and the slice's public shape are unchanged.

## Core business logic

| Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Where                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| **Who is who.** Visitor (not signed in) → Member (signed in) → Customer (member with ≥ 1 active entitlement) → Admin (staff account with an admin role). Customer is derived from entitlements in the library feature; it is not a separate role.                                                                                                                                                                                                                                                                                           | `types.ts`, `utils.ts`              |
| **Admin roles are bundles of permissions** (`owner` = the admin; co-admin roles `co_admin`, `editor`, `support`, `finance`). The UI only checks permissions (`can('content.write')`), never role names, so new roles need no frontend change. Permissions come from the server with the user (`/me`), so a role change applies at the next sign-in or refresh. Who may change roles: see the admin FEATURE.md.                                                                                                                              | `ROLE_PERMISSIONS`, `hasPermission` |
| **Restricted accounts cannot log in.** After a correct password, a `blocked` account gets "This account has been restricted by the admin…"; its session is not restored on startup. (Checked after the password, so it does not reveal which emails exist.)                                                                                                                                                                                                                                                                                 | server (`/auth/login`)              |
| **Session model.** Login returns `{ user, accessToken }`. The access token lives **only in Redux memory**; the refresh token is an httpOnly cookie set by the server. On startup `AuthBootstrap` calls `restoreSession` (→ `/auth/refresh`). Until it finishes, status is `unknown` and guards show a loader instead of redirecting.                                                                                                                                                                                                        | `authSlice.ts`, `AuthBootstrap.tsx` |
| **Status machine:** `unknown → authenticated │ anonymous`. `login`/`register` → authenticated; `logout` (even if the server call fails) and `sessionExpired` (refresh failed) → anonymous.                                                                                                                                                                                                                                                                                                                                                  | `authSlice.ts`                      |
| **Same error for wrong email or wrong password** ("Incorrect email or password."), so attackers cannot discover which emails have accounts.                                                                                                                                                                                                                                                                                                                                                                                                 | server (`/auth/login`)              |
| **Password policy:** ≥ 8 characters, lowercase, uppercase, number. Defined once (`PASSWORD_RULES`) and used by the form and its helper text. The server enforces the same rule.                                                                                                                                                                                                                                                                                                                                                             | `utils.ts`, `schemas.ts`            |
| **Register requires accepting Terms & Privacy.** Duplicate emails are rejected (case-insensitive).                                                                                                                                                                                                                                                                                                                                                                                                                                          | `schemas.ts`, server                |
| **Return to where you were.** Guards send anonymous users to `/login?next=<path>`; after login the user goes to `next`, but only if it is a same-site path (`safeRedirectPath` blocks open redirects). Default after login: the **homepage** `/` for everyone (learners and staff); after sign-up: `/courses`.                                                                                                                                                                                                                              | `guards.tsx`, `LoginPage.tsx`       |
| **Visitors can look, not click.** Every page is public except the account, library, player and admin areas. `VisitorGate` (mounted by the site layout) sends a visitor to `/login?next=<current page>` on **any click** on a button, link, field, tab or chip, and they come back after logging in. Open: the login, sign-up and legal pages, links to home/login/sign-up/legal, the theme switch (`data-guest-ok`) and dialog close buttons (`visitorGate.ts`). `useRequireLogin().guard(handler)` stays as a second check inside actions. | `VisitorGate.tsx`, `visitorGate.ts` |
| **Admin area is not advertised.** `RequireAdmin` shows a 404 (not "forbidden") to non-admins. Guards are UX only; the server checks every request.                                                                                                                                                                                                                                                                                                                                                                                          | `guards.tsx`                        |

### Sign-up details, goals and invites

- Sign-up asks for a **mobile number** (`normalizePhone` → `+91 XXXXX XXXXX`; other formats are refused), then
  sends new learners to `/welcome` (account feature) for their goals.
- `User.profile` (`LearnerProfile`): learner type, qualification, state, city, target exam, **interests** (catalogue
  category ids), avatar. `needsOnboarding` until the goals step is done. `updateProfile` / `changePassword` thunks
  (changing the email needs the current password and an unused address).
- **Goals personalise the site** through `useInterests()`: the profile's interests, or — for visitors — the goals
  picked on the homepage (`guestGoalsSlice`, kept in `localStorage` `guest_interests`).
- **Invites:** every learner has a stable code; `/register?ref=CODE` sends it with the sign-up and the server stores
  who invited them (unknown codes are ignored). Rewards: see the account FEATURE.md.
- **Co-admin** (`co_admin`) permissions: `content.view`, `content.write`, `site.write`, `access.grant`,
  `users.view`, `orders.view`, `reports.export`, `resources.manage` — courses **with their files and prices**, free
  resources, Prompt studio, the exam calendar, the
  whole site and learner access; not offers, refunds, staff or restrictions.

## Public API (`index.ts`)

`AccountMenu`, `AuthBootstrap`, `VisitorGate`, `RequireAuth`, `RequireAdmin`, `useAuth`, `useInterests`, `useRequireLogin`, `authRoutes`,
`selectCurrentUser`, `sessionExpired`, `updateProfile`, `changePassword`, `phoneField`, `strongPassword`,
`EMPTY_PROFILE`, `normalizePhone`, `needsOnboarding`, `LEARNER_TYPE_LABEL`,
`QUALIFICATION_LABEL`, `INDIAN_STATES`, `hasPermission`, `isAdmin`, `ROLE_LABEL`, `ROLE_DESCRIPTION`, `ROLE_PERMISSIONS`, and for the
admin feature the users table (from `/bootstrap` → `admin.accounts`): `selectAccounts`, `accountBlocked`, `accountUnblocked`,
`adminRoleChanged`; types `User`, `Account`, `AccountStatus`, `Permission`, `AdminRole`.

## Routes

| Path               | Page                 | Access                                            |
| ------------------ | -------------------- | ------------------------------------------------- |
| `/login`           | `LoginPage`          | Public (signed-in users are redirected to `next`) |
| `/register`        | `RegisterPage`       | Public (signed-in users are redirected)           |
| `/auth/complete`   | `AuthCompletePage`   | After Google sign-in (finishes the session)       |
| `/forgot-password` | `ForgotPasswordPage` | Public                                            |
| `/reset-password`  | `ResetPasswordPage`  | Public (link from the email)                      |
| `/verify-email`    | `VerifyEmailPage`    | Public (link from the email)                      |

## Data and API

- **Session:** `login` / `register` / `verifyTwoFactor` / `completeExternalLogin` store the access token **only in
  memory** (`src/api/http.ts`); the refresh token is an httpOnly cookie. `restoreSession` (run by `AuthBootstrap`)
  calls `/auth/refresh`, then `/me`, then reloads `/bootstrap`. A 401 is retried once after a refresh; if that
  fails, `onSessionExpired` dispatches `sessionExpired()`.
- **Two-step codes:** a `twoFactorRequired` login answer keeps `challengeId` in the slice and the login page shows
  `TwoFactorForm` (`POST /auth/2fa/verify`).
- **Passwords never leave the browser as readable text.** `sealPasswords.ts` encrypts `password`,
  `currentPassword` and `newPassword` (`GET /auth/password-key`, Web Crypto) before every request that carries one;
  details in `backend/docs/api/auth.md`. It works on HTTPS and localhost only; elsewhere login shows why it is off.
- **Eye button:** every password field is a `FormPasswordField` / `AppPasswordField` (`components/ui`).
- **Google:** `GoogleButton` links to `/auth/google/start?next=…`; the server returns to `/auth/complete`.
  `?error=` codes on `/login` become readable messages; staff with two-step codes come back with `?challenge=`.
  A password account with an unverified email logs in with the password once, which connects Google.
- **Open to visitors:** `/forgot-password`, `/reset-password`, `/verify-email` and `/auth/complete` are outside the
  visitor gate, like login and sign-up.
- **Accounts:** the staff accounts and their passwords are in `LOGIN.md` (repository root, never published). The
  test API (`backend/e2e_server.py`) uses demo accounts: `admin@demo.in` / `coadmin@demo.in` (`Admin@1234`) and
  `student@demo.in` / `member@demo.in` (`Demo@1234`).

Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.
