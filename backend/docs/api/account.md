# account: the signed-in user's own account

Code: `app/modules/account/routes.py`. All endpoints need a signed-in user.

| Method | Path                               | Body / returns                                                                    |
| ------ | ---------------------------------- | --------------------------------------------------------------------------------- |
| GET    | `/me`                              | `User`                                                                            |
| PATCH  | `/me`                              | `{ name?, phone?, email?, currentPassword?, profile?: Partial<LearnerProfile> }` → `User` |
| POST   | `/me/password`                     | `{ currentPassword, newPassword }` → `User`; other devices are signed out         |
| POST   | `/me/avatar`                       | multipart `file` (JPG/PNG/WebP ≤ 2 MB) → `User` with `profile.avatarUrl`          |
| GET    | `/me/sessions`                     | `[{ id, label, location, lastActiveAt, isCurrent }]`                              |
| DELETE | `/me/sessions/:id`                 | sign out one device                                                               |
| DELETE | `/me/sessions`                     | sign out every other device                                                       |
| GET    | `/me/orders`                       | `Order[]`, newest first (failed and refunded included)                            |
| GET    | `/me/referrals`                    | `{ code, rewardPaise, rewardDays, friends: [{ friendId, name, joinedAt, status, couponCode }] }`           |
| POST   | `/me/referrals/:friendId/claim`    | 201 `Coupon` (₹100 off, one use, 60 days)                                         |
| POST   | `/me/2fa/setup`                    | staff only → `{ secret, otpauthUrl }` (show as a QR code)                          |
| POST   | `/me/2fa/enable`                   | `{ code }` → `{ recoveryCodes: string[10] }` (shown once)                         |
| POST   | `/me/2fa/disable`                  | `{ code }` → `{ ok }`                                                             |
| GET    | `/me/export`                       | all my data as JSON (India DPDP Act: right to access), 5 per day                  |
| DELETE | `/me`                              | `{ password, confirm: "DELETE" }`: erases personal data; orders stay anonymised   |

## Rules

- Name ≥ 2 characters; phone `+91` mobile; `learnerType` and `qualification` from the fixed lists.
- **Changing the email** needs the current password and an unused address, and sends a new verification email.
- The website sends `currentPassword`, `newPassword` and `password` **sealed** ([auth](auth.md)).
- A Google-only account can **set** a password (no current password needed).
- **Invite rewards:** a friend who signed up with my code (`/register?ref=CODE`) and has a paid order lets me
  claim once per friend. Codes are `FIRSTNAME` + 4 characters (same algorithm as the frontend).
- **Delete:** staff accounts are removed by the admin instead.
