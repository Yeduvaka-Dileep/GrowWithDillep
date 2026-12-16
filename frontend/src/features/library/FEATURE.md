# Feature: library

Entitlements (who may view what, until when), the client copy of the access decision, access badges, and the
**My Library** page.

> **Status:** connected to the API. Entitlements come from `/bootstrap` (`me.entitlements`, or
> `admin.entitlements` for staff); only the server creates them (payment, admin grant).

## Core business logic

### Entitlement = the right to view a resource for a period

`{ userId, resource, startsAt, expiresAt, status: active | revoked, source: purchase | admin_grant | free }`

- **Expired is never stored. It is always derived live** from `expiresAt`. Content locks at the exact moment of
  expiry, even if no background job has run. The page re-evaluates every minute (`useNow`), so an open page flips
  to "Expired" on time.
- **Display states** (`entitlementState`):

  | State       | Rule                                                                          |
  | ----------- | ----------------------------------------------------------------------------- |
  | `scheduled` | `now < startsAt`                                                              |
  | `active`    | `startsAt ≤ now < expiresAt` and more than 7 days left                        |
  | `expiring`  | 7 days or fewer left (`EXPIRING_SOON_DAYS`, the same as the reminder email)   |
  | `expired`   | `now ≥ expiresAt`                                                             |
  | `revoked`   | the admin removed access or a refund was made; this wins over everything else |

### Resource tree and inheritance

Resources have a **materialised path** (`/sec_courses/crs_ssc_cgl/`). An entitlement on a resource covers
**everything whose path starts with it** (a grant on the section `/sec_courses/` would unlock every course). Products
are sold per course, so purchases always create course entitlements.

### The access decision: `computeAccess` (mirror of the server's `can_access`, ARCHITECTURE §6.3)

Evaluated in this order:

1. Resource `hidden` → only admins (`admin`), everyone else `hidden`.
2. Viewer is an admin → `admin` (can view).
3. Visibility `public` → `public`; lesson marked preview → `preview`.
4. Not signed in → `login_required`.
5. Visibility `members` → `members` (any signed-in user).
6. Paid: an **active** entitlement of this user on the resource **or any ancestor** → `owned`, or `expiring` when
   7 days or fewer are left. When several cover it, the **latest expiry wins**.
7. A covering entitlement that has lapsed (not revoked) → `expired` (offer renewal).
8. Otherwise → `locked` (offer plans).

The UI uses this only for badges and buttons. **The server repeats the check on every request.**

### Renewal rule: `calculateNewExpiry`

- New expiry = **max(now, current expiry) + validity days**, so renewing early never loses paid days.
- Renewing after expiry starts from now (and resets `startsAt`).
- A price with a **fixed end date** ("until exam day") sets the expiry to that date, but **never shortens**
  existing access.
- A purchase **renews the user's existing non-revoked entitlement on the same resource**. A revoked one is never
  revived; a new entitlement is created instead (`entitlementGranted`).

### Admin changes (admin feature, permission `access.grant`)

- **Grant** = `entitlementGranted` with `source: admin_grant` and `grantedBy` (the staff member). Same renewal
  rule as a purchase.
- **Extend** (`entitlementExtended`) adds days with the renewal rule; extending lapsed access restarts it today.
- **Revoke** (`entitlementRevoked`) locks immediately; **restore** (`entitlementRestored`) re-activates the same
  record with its dates.

### My Library page

- Tabs **Active** (active, expiring, scheduled; soonest expiry first) and **Expired** (expired, revoked; most
  recent first). The tab is kept in the URL (`?tab=expired`).
- An alert appears for each item that is **expiring**, with a renew link (`/courses/:slug#plans`).
- Each card shows how much of the access period is used, the end date, and the next action: **Continue** (opens
  the course player `/learn/:slug`, learning feature) while access lasts, **Renew** when expiring or expired.
  Revoked items explain that support can help. The page header links to **My downloads** (`/downloads`).

## Public API (`index.ts`)

`AccessBadge`, `useAccess`, `useMyEntitlements`, `useRenewableEntitlement`, `useViewer`, `libraryRoutes`,
`entitlementGranted`, `entitlementRevoked`, `entitlementExtended`, `entitlementRestored`,
`selectAllEntitlements`, `selectRenewableEntitlement`, `calculateNewExpiry`, `computeAccess`, `entitlementState`,
`isEntitlementActive`, `EXPIRING_SOON_DAYS`, types `EntitlementSource`, `EntitlementState`, `Entitlement`, `ResourceRef`, `AccessInfo`, `AccessState`, `AccessTarget`,
`Visibility`, `ResourceType`.

## Routes

| Path                        | Page            | Access                    |
| --------------------------- | --------------- | ------------------------- |
| `/library` (`?tab=expired`) | `MyLibraryPage` | Signed in (`RequireAuth`) |

## Data and API

`GET /me/library` (also in `/bootstrap`). Grants, extensions and removals are admin endpoints
(`/admin/access/*`, `/admin/bulk/access`); after a purchase or an admin change the app reloads `/bootstrap`.
`computeAccess` still decides what lists show. Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Tests

`utils.test.ts` covers every branch of the access decision, ancestor inheritance, expiry at the exact instant, the
renewal rule, and fixed end dates. `entitlementsSlice.test.ts` covers create, renew and revoke-then-buy.
`AccessBadge.test.tsx` covers the badge texts.
