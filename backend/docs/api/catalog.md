# catalog: courses, free resources and plans

Code: `app/modules/catalog/`. A **course** with `visibility: "paid"` is sold through plans; `"public"` is a
**free resource**. Each paid course has one **product** (`prd_<course>`) whose **prices** are its plans.

## Public

| Method | Path                         | Returns                                                                 |
| ------ | ---------------------------- | ----------------------------------------------------------------------- |
| GET    | `/catalog`                   | `{ categories, sections, courses, products }` (published; staff: all)   |
| GET    | `/catalog/courses/:slug`     | `{ course, access: { state, canView, expiresAt?, daysLeft? } }`         |
| GET    | `/catalog/prices/:priceId`   | `{ product, price, resources }`; 404 when the plan is not on sale       |

`access.state` is the server's decision: `admin`, `public`, `preview`, `members`, `owned`, `expiring` (≤ 7
days left), `expired`, `login_required`, `locked`, `hidden`. Draft and disabled courses are 404 for non-staff.

## Admin (permission `content.write`)

| Method | Path                               | Body / returns                                                          |
| ------ | ---------------------------------- | ----------------------------------------------------------------------- |
| POST   | `/admin/courses`                   | `CourseDraft` → 201 `{ course, product }`                               |
| PUT    | `/admin/courses/:id`               | `CourseDraft` → `{ course, product }`                                   |
| PATCH  | `/admin/courses/:id/status`        | `{ status: "draft" \| "published" \| "archived" }` → `Course`           |
| DELETE | `/admin/courses/:id`               | `{ ok, learnersWithAccess }`; the product goes off sale                 |

`CourseDraft` = the course fields (`slug, title, subtitle, description[], categoryId, visibility, status, level,
language, imageUrl, instructor, outcomes[], modules[], isFeatured`) plus `plans[]`
(`{ id?, label, amountPaise, compareAtPaise?, validityDays? | fixedEndsAt?, isRecommended }`). Lessons are
`{ id, title, kind, durationMin?, pages?, isPreview, file?: { mediaId, name, mimeType, sizeBytes }, text?, youtubeUrl? }`;
upload the file first (`POST /admin/media`, see [learning](learning.md)).

## Rules (same sentences as the admin screens)

- **Free resources** (create, edit, status, delete) need `resources.manage` (owner, co-admin): "Only the admin and
  co-admins can manage free resources."
- **A free resource has no mandatory field** (`free_resources.py`): the server fills in a missing title (from the
  other text), web address and lesson names, and drops blank lessons. Only a request with **everything** empty is
  refused: "All fields are empty. Fill in at least one field." Its category may be empty (`categoryId: ""`).
- **`youtubeUrl`** (video lessons): any link to one YouTube video; stored in one standard form. It is returned only
  to staff with `content.write`; learners get the video id from the lesson endpoint after the access check.
- Slug (paid courses): lowercase words with hyphens, unique: "Another course already uses this web address (slug)."
- Publishing a **paid** course needs at least one lesson and at least one plan.
- Plans: price above ₹0, original price higher than the price, N days (1–3650) or a last day, at most one "Best value".
- Saving creates or updates the product with the plans in the same transaction; a paid course with no plans is
  off sale. Deleting a course detaches it from its product, which goes off sale.
- Prices are integers in paise; buyers never send an amount (checkout reads it from here).
