# admin: users, team, access and the activity log

Code: `app/modules/admin/` (rules in `rules.py`, a port of the admin screens' `rules.ts`). Course, offer,
order, site, prompt, review, exam and message endpoints are in their own modules. **Non-staff get 404.**

## Roles

| Role       | Permissions                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| owner      | everything                                                                                                   |
| co_admin   | content.view, content.write, site.write, access.grant, users.view, orders.view, reports.export, resources.manage |
| editor     | content.view, content.write, site.write                                                                      |
| support    | content.view, access.grant, users.view, orders.view                                                          |
| finance    | products.write, users.view, orders.view, orders.refund                                                       |

The first owner and co-admins are created by `flask seed` from `.env` (LOGIN.md §9).

## Endpoints

| Method | Path                                   | Permission        | Body / returns                                            |
| ------ | -------------------------------------- | ----------------- | --------------------------------------------------------- |
| GET    | `/admin/users`                         | users.view        | `Account[]` with `activeAccess`, `totalAccess`            |
| GET    | `/admin/users/:id`                     | users.view        | `{ account, entitlements, orders }`                       |
| POST   | `/admin/users/:id/restrict`            | users.manage      | `{ restrict, reason }` → `Account`                        |
| PUT    | `/admin/users/:id/role`                | admins.manage     | `{ role: "co_admin" \| "editor" \| "support" \| "finance" \| null }` → `Account` |
| GET    | `/admin/entitlements`                  | users.view        | every access record                                       |
| POST   | `/admin/access`                        | access.grant      | `{ userId, resourceId, validityDays \| fixedEndsAt, label }` → 201 `Entitlement` |
| POST   | `/admin/access/:id/extend`             | access.grant      | `{ days }`                                                |
| POST   | `/admin/access/:id/revoke`             | access.grant      | —                                                         |
| POST   | `/admin/access/:id/restore`            | access.grant      | —                                                         |
| POST   | `/admin/bulk/access`                   | access.grant      | `{ userIds, action: grant \| extend \| revoke, resourceId, validityDays?, fixedEndsAt?, label }` → `{ done, skipped }` |
| POST   | `/admin/bulk/restrict`                 | users.manage      | `{ userIds, restrict, reason }` → `{ done, skipped }`     |
| GET    | `/admin/batches`                       | access.grant      | saved groups                                              |
| PUT    | `/admin/batches/:id`                   | access.grant      | `{ name, userIds }`                                       |
| DELETE | `/admin/batches/:id`                   | access.grant      | `{ ok }` (people and access untouched)                    |
| POST   | `/admin/renewals/reminders`            | access.grant      | `{ entitlementIds }` → `{ done, skipped }` (emails sent)  |
| POST   | `/admin/renewals/extend`               | access.grant      | `{ entitlementIds, days }` → `{ done, skipped }`          |
| GET    | `/admin/carts`                         | users.view        | `{ userId: CartItem[] }`                                  |
| POST   | `/admin/carts/offer`                   | access.grant      | `{ userId, percent (5–30), days (1–14), productIds }` → 201 `Coupon` (id starts `cpn_cart_`, which marks the cart as "offer sent") + a bell message |
| GET    | `/admin/audit`                         | any staff         | owners: the activity log; others: reminder entries only   |

## Rules

- **Team:** only owners change roles; nobody changes their own; co-admins never touch the owner; ownership is
  not assigned from the panel; the last owner cannot be removed; restricted accounts cannot get a staff role.
  A role change takes effect on the person's next request.
- **Restrict:** owners only; not yourself; not staff; reason ≥ 5 characters (kept in the log). The person is
  signed out everywhere at once. Lifting it restores everything.
- **Give access:** 1–3650 days or a future end date; restricted accounts refused; existing access is
  **extended** (max(now, end) + days), never shortened. Revoke locks immediately; restore refuses when newer
  access exists.
- **Bulk:** 1–500 users; each checked like a single change; those that cannot be changed are **skipped with the
  reason**; staff are never changed in bulk. One log entry per bulk action.
- **Reminders:** one email per person even when several courses end; restricted accounts and removed access
  are skipped.
- **Activity log:** every admin change everywhere writes who (name, role), what, when and the record ids.
