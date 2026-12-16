# library: my access records

Code: `app/modules/library/routes.py`, rules in `app/core/access.py`.

| Method | Path          | Returns                                     |
| ------ | ------------- | ------------------------------------------- |
| GET    | `/me/library` | `Entitlement[]` of the signed-in user       |

`Entitlement = { id, userId, resource: { id, type, title, slug, path }, status: "active" | "revoked", source:
"purchase" | "admin_grant" | "free", productName, startsAt, expiresAt, orderId, grantedBy }`.

## Rules

- **Expired is never stored**: it is derived from `expiresAt` on every check, so content locks at the exact moment.
- An entitlement covers everything whose path starts with its resource path (a section unlocks its courses).
- **Renewal:** new end = **max(now, current end) + validity days**; a fixed end date never shortens access;
  renewing after expiry restarts from now. A revoked record is never revived; a new one is created.
- Entitlements are created only by the server: a verified payment ([checkout](checkout.md)) or an admin grant
  ([admin](admin.md)).
