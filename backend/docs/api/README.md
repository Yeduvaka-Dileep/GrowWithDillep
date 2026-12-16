# API reference

Base path: **`/api/v1`**. One document per module:

| Module                                | What it covers                                                        |
| ------------------------------------- | --------------------------------------------------------------------- |
| [auth](auth.md)                       | Sign-up and login (email + password, Google), sessions, reset, 2FA    |
| [account](account.md)                 | My profile, password, avatar, devices, orders, invite rewards, privacy |
| [bootstrap](bootstrap.md)             | Everything the app shows, in one call                                  |
| [catalog](catalog.md)                 | Courses, free resources, plans; admin course editor                    |
| [library](library.md)                 | My access records                                                      |
| [learning](learning.md)               | Opening lessons, files, uploads, saved lessons                         |
| [cart](cart.md)                       | Cart and wishlist                                                      |
| [checkout](checkout.md)               | Paying, offers, receipts; admin orders, refunds and offers             |
| [cms](cms.md)                         | Site settings, homepage, legal pages                                   |
| [careers](careers.md)                 | Exam calendar and reminders                                            |
| [prompts](prompts.md)                 | Prompt studio                                                          |
| [reviews](reviews.md)                 | Course reviews and moderation                                          |
| [notifications](notifications.md)     | The bell and admin messages                                            |
| [admin](admin.md)                     | Users, team, access, bulk, groups, renewals, carts, activity log       |

## Conventions

- **JSON in camelCase**, the same shapes as `frontend/src/features/*/types.ts`.
- **Money** is integer **paise** (`49900` = ₹499). **Dates** are ISO 8601 UTC (`2026-12-11T11:59:38.271Z`).
- **Auth:** `Authorization: Bearer <accessToken>` (15 minutes). The refresh token is an httpOnly cookie that
  only `/auth/refresh` and `/auth/logout` read.
- **Errors** always look like:

  ```json
  { "error": { "code": "rule", "message": "Add at least one lesson before publishing.", "fields": { "slug": "…" } } }
  ```

  `message` is written for people; the frontend shows it as it is.

  | Status | Meaning                                                                    |
  | ------ | -------------------------------------------------------------------------- |
  | 400    | Bad input (`code: bad_request`)                                            |
  | 401    | Not signed in, or the session ended                                        |
  | 402    | Payment declined                                                           |
  | 403    | Signed in but not allowed (or account restricted)                          |
  | 404    | Not found. **Admin routes answer 404 to non-staff** (the area is not advertised) |
  | 409    | Already exists (e.g. email used)                                           |
  | 422    | A business rule refused it (`code: rule`) or validation failed (`code: validation`) |
  | 429    | Too many attempts (rate limits)                                            |

- **Permissions** (staff): `content.view`, `content.write`, `site.write`, `products.write`, `access.grant`,
  `users.view`, `users.manage`, `orders.view`, `orders.refund`, `admins.manage`, `reports.export`,
  `resources.manage`. Roles: owner (all), co_admin, editor, support, finance (see [admin](admin.md)).
- **Activity log:** every admin change writes one entry (who, role, what, when, record ids).
