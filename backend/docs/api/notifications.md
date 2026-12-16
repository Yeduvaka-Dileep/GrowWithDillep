# notifications: the bell and admin messages

Code: `app/modules/notifications/routes.py`, segments in `app/services/viewer.py`.

The bell's alerts about access ending, reminded exams, wishlist offers, personal offers and the cart are
computed in the browser from the learner's own data (bootstrap). The server keeps the **admin messages** and
what each learner **read** or **cleared**.

| Method | Path                            | Who          | Body / returns                                         |
| ------ | ------------------------------- | ------------ | ------------------------------------------------------ |
| GET    | `/me/notifications`             | signed in    | `{ broadcasts (that reach me), read, cleared }`        |
| POST   | `/me/notifications/read`        | signed in    | `{ ids }` → `{ read, cleared }`                        |
| POST   | `/me/notifications/clear`       | signed in    | `{ ids }` → `{ read, cleared }` ("Clear all")          |
| GET    | `/admin/broadcasts`             | `site.write` | `Broadcast[]`                                          |
| POST   | `/admin/broadcasts`             | `site.write` | `{ title, body, link?, segment }` → 201 `Broadcast`    |
| DELETE | `/admin/broadcasts/:id`         | `site.write` | `{ ok }` (disappears from bells)                       |

## Rules

- **Segment:** `userIds` (named people) wins; otherwise `who` = `everyone` / `customers` (has active access) /
  `non_customers`, optionally only some goals (`interests`).
- Title 5–80, body ≤ 300, link = site path or `https://`.
- Read and cleared lists keep the latest 500 ids per learner. Ids encode the situation, so a new situation shows again.
