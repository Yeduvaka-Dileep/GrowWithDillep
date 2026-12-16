# reviews: course reviews

Code: `app/modules/reviews/routes.py`.

| Method | Path                                   | Who              | Body / returns                                   |
| ------ | -------------------------------------- | ---------------- | ------------------------------------------------ |
| GET    | `/reviews`                             | public           | approved reviews + my own (any status)           |
| PUT    | `/courses/:courseId/reviews/me`        | buyers           | `{ rating, text }` → `Review` (status `pending`) |
| GET    | `/admin/reviews`                       | `content.write`  | every review                                     |
| POST   | `/admin/reviews/:id/moderate`          | `content.write`  | `{ status: "approved" \| "rejected" }`           |
| POST   | `/admin/reviews/:id/reply`             | `content.write`  | `{ reply }` (≤ 500; empty removes it)            |
| DELETE | `/admin/reviews/:id`                   | `content.write`  | `{ ok }`                                         |
| POST   | `/admin/reviews/:id/promote`           | `site.write`     | copies it into the homepage testimonials (once)  |

## Rules

- **Buyers only:** the server's access state for the paid course must be `owned`, `expiring` or `expired`.
- 1–5 stars, 20–1000 characters, **no links**. One review per learner per course; editing sends it back to
  `pending`. Nothing is public until approved.
- Reviewer names are first name + initial. Approving, rejecting or deleting updates the course's rating and
  count from approved reviews.
- Promote: approved reviews only, once; creates a testimonials block at the end of the homepage if none exists.
