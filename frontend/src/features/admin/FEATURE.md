# Feature: admin

The admin panel at `/admin`: sales (revenue, orders and refunds, offers), the catalog (**Courses**: one module for
course details, files in any format, free/paid type and prices; **Prompt studio**), learners (users and their
access, renewals, bulk access), engagement (notifications, abandoned carts, reviews, exam calendar), site
settings, the team of co-admins, and the activity log.

> **Status:** connected to the API. Every change goes through an admin command (`store/commands/*`,
> `adminCommand`) that checks the permission and the rules in the browser for a quick message, calls the
> admin endpoint (the server checks again and writes the activity log), then reloads `/bootstrap`. Pages
> read data only through `hooks/useAdminData.ts` (TanStack Query shape).

## Core business logic

### Admin and co-admins (ARCHITECTURE §2.2)

`owner` is **the admin**. Every other staff role is a **co-admin** role with fewer permissions. The UI checks
permissions, never role names.

| Role               | Courses (with prices) & Prompt studio | Offers | See users | Access, renewals, bulk | Restrict users | Revenue & orders | Refunds | Site, notifications, exam calendar | Team & activity log |
| ------------------ | :-----------------------------------: | :----: | :-------: | :--------------------: | :------------: | :--------------: | :-----: | :--------------------------------: | :-----------------: |
| **Admin (owner)**  |                  ✅                   |   ✅   |    ✅     |           ✅           |       ✅       |        ✅        |   ✅    |                 ✅                 |         ✅          |
| **Co-admin**       |                  ✅                   |   —    |    ✅     |           ✅           |       —        |        ✅        |    —    |                 ✅                 |          —          |
| **Content editor** |                  ✅                   |   —    |     —     |           —            |       —        |        —         |    —    |                 ✅                 |          —          |
| **Support**        |                 view                  |   —    |    ✅     |           ✅           |       —        |        ✅        |    —    |                 —                  |          —          |
| **Finance**        |                   —                   |   ✅   |    ✅     |           —            |       —        |        ✅        |   ✅    |                 —                  |          —          |

Course prices are part of the course (`content.write`), so admins **and co-admins** set them.

The admin and co-admins also have `reports.export` (Excel downloads of reports and stats) and `resources.manage`
(the **Free resources** module). Content editors work on paid courses only.

Rules (`rules.ts`, tested in `rules.test.ts`):

- **Only owners** (`admins.manage`) add co-admins, change their role or remove them. Co-admins **can never change
  or remove the admin**, and cannot add other co-admins.
- Nobody changes **their own** role. **The last owner cannot be removed.** Ownership is not handed out from the
  panel (assignable roles: co-admin, editor, support, finance).
- A restricted account cannot be given a staff role.
- Removing a co-admin makes them a normal user; their own purchases are untouched.

### Users and restricting access

- The users list shows every account with **active / total access**, filters (all, customers, no access, staff,
  restricted) and search; filter and search are kept in the URL (`?filter=&q=`). Dashboard shows the counts.
- **Restrict** (only owners, `users.manage`) blocks the account: it cannot log in and its session is not restored.
  A **reason (≥ 5 characters) is required** and kept in the activity log. Staff accounts and your own account cannot
  be restricted. Lifting the restriction restores everything (purchases and dates are kept).

### Giving content access (co-admins, support and owners: `access.grant`)

- **Give access** to a course or a whole section for **N days (1–3650)** or **until a date** (23:59 IST). If the
  user already has access to that content, it is **extended** with the renewal rule (max(now, current end) +
  days), never shortened. Recorded with `source: admin_grant` and `grantedBy`.
- **Extend** adds days the same way. **Remove** locks the content immediately (record kept, shown as "Removed").
  **Restore** re-activates a removed record unless the user has newer access to the same content.
- Restricted accounts cannot be given access.

### Paid access and expiry (with checkout and library)

A user pays for a **price** of a **product**; the product unlocks courses or sections. The price sets how long
access lasts (days from purchase, or a fixed end date). After payment the library feature creates the entitlement
with that end date; content locks at that moment (checked live). See the library and checkout FEATURE.md files.

### Free resources (`/admin/free-resources`): admin and co-admins only

Free notes, PDFs, videos and files that anyone can open; signed-in learners can download and print them (public page
`/free-resources`). Under the hood a free resource is a course with `visibility: 'public'`, so it uses the same list
and editor as Courses (`ContentListPage` / `CourseEditorPage` with `kind="free"`, config in
`components/content/courseKinds.ts`), without plans and prices.

- **Add**: **New free resource** → details, then **Files and lessons**: one **Upload file** per lesson, any allowed
  format (same upload rules as courses, the original is kept for download), articles typed in. Publish when ready.
- **No field is mandatory** (`freeResourceSchema.ts`). Only when **all** are empty, Create / Save shows "All fields
  are empty. Fill in at least one field." The server fills in a missing title, web address and lesson names.
- **Edit**: click the row or **⋮ → Edit**. **Publish / Move to drafts / Disable** from the same menu.
- **Delete**: **⋮ → Delete** asks to confirm; it cannot be undone (disable instead to hide it for now).
- **Search, status filter and Export to Excel** like the Courses list; the table shows learners and lessons.
- **Who**: nav item, routes (`resources.manage`) and the commands (`saveCourse`, `setCourseStatus`, `deleteCourse`
  refuse free items without `resources.manage`: "Only the admin and co-admins can manage free resources.").
- A free item opened at `/admin/courses/:id` (or a paid one at `/admin/free-resources/:id`) is redirected to its own
  module.

### Courses (`/admin/courses`): one module for paid content, files and prices

The former Content, Media library and Products & prices screens are merged: an admin or co-admin creates or edits
a course **together with its price** in one form and one save (`saveCourse`).

- **Details**: title, web address (slug, unique, suggested from the title), subtitle, description, goal, level,
  language, instructor, outcomes.
- **Curriculum**: modules → lessons (reorderable). Each lesson has an **Upload file** button that accepts **any
  format** — PDF, Word, slides, sheets, text, video, audio, images, zip, epub… The lesson type follows the file
  (`classifyFile`). A **video** lesson takes a **YouTube link** instead of a file (`LessonVideoField`, with a
  preview); learners watch it inside the lesson. Unknown formats become "Other file". **Articles** are written in a text box. Length is minutes
  (video/audio/article) or pages (PDF/document). Any lesson can be a **free preview**.
- **Upload rules** (`rules.ts`): video 4 GB, audio 500 MB, PDF 200 MB, documents 100 MB, images 20 MB, other files
  500 MB. **Refused**: programs and scripts (exe, msi, bat, cmd, sh, ps1, apk, dll, jar, js, php…), **SVG and
  HTML** (they can run scripts) and files without an extension; empty files. Pipeline (ARCHITECTURE §8.1):
  uploading → processing (paid: video → encrypted HLS, PDF/documents → page images; free: the original is kept for
  download) → ready.
- **Publishing**: status (**Draft**, **Published**, **Disabled** = `archived`: hidden, nobody can open it, access
  dates kept), featured flag, cover image. Paid or free is fixed by the module (Courses = paid, view-only in the
  account; Free resources = anyone can open, download and print).
- **Plans & prices** (paid courses only): name, amount (₹, stored in paise), optional original price (must be
  higher), access for **N days** or **until a date**, at most **one "Best value"**. Saving creates or updates the
  course's product (`prd_<course>`, one per course) with these plans; a paid course with no plans can be a draft
  but **cannot be published**.
- **A paid course needs at least one lesson to be published.**
- **Delete** removes the course and takes its product off sale. The dialog says how many learners currently have
  access and suggests disabling instead.
- Unsaved changes are protected: leaving the editor asks for confirmation; closing the tab shows the browser prompt.

### Prompt studio (`/admin/prompts`, `content.write`: admin, co-admin, editor)

Table of prompts with search and category/status filters; **Add prompt** / edit dialog (title, summary,
category, AI tools, format: text / PDF / document / link, file upload, link, prompt text with `{{blanks}}`, tags,
featured, draft/published); **Categories** dialog to add categories and delete empty ones. Rules and commands:
`prompts` feature `promptProblem`, `store/commands/promptCommands.ts`. See `prompts/FEATURE.md`.

### Offers (coupons)

Rules live in `features/checkout/utils.ts` (`evaluateCoupon`), so checkout and admin use the same logic.

- Code: 3–20 letters/digits, unique, case-insensitive. Discount: **percent (1–100)** or **amount (≥ ₹1)**; the
  total never goes below ₹0.
- Optional limits: products, **specific users** ("give an offer to a user"), start and last day, total uses.
  **Each user can use a code once.** The product and user lists have a **search box** and **Select all /
  Deselect all** (acting on what the search shows; `MultiSelectList`).
- "Show at checkout" lists the offer under **Offers for you** for users who can use it; otherwise the user must type
  it. Users outside a targeted offer get the generic "This code is not valid." (offers are not discoverable).
- From a user's page, **Give an offer** creates a one-use personal code for that user.
- The discount is recalculated when paying (server side in the real app); the order records code and discount.

### Excel exports (`exports.ts`, `reports.export`: admin and co-admin)

Every report or stats screen has **Export to Excel** (`ExportExcelButton`): Dashboard (platform figures + revenue),
Revenue (summary, revenue by day, top products), Orders (with email and phone), Users, Renewals, Abandoned carts,
Offers, Courses, Prompt studio and the Activity log. The file holds what the screen shows (filters applied), with
money in rupees as numbers and dates in India time. The `.xlsx` is written in the browser by `lib/xlsx.ts` (no
library). With the API, large exports should come from `GET /admin/reports/<name>.xlsx`.

### Revenue (`/admin/revenue`, `sales.ts`)

Money is counted from **paid** orders only, after offer discounts; refunded orders count as zero. Days and months
are **Indian Standard Time**.

- Tiles: today, this month, last 30 days (with the change against the 30 days before, and the average order),
  refunds in 30 days, **payment success** (paid ÷ all checkout attempts in 30 days) and **renewal rate**.
- **Renewal rate:** of the paid plans whose access ended in the last 90 days, the share where the same user bought
  the same product again.
- A column chart of revenue per day for 30 or 90 days (`?days=90`), with a hover/focus value on every column and a
  **table view** of the same data. Top-selling products by revenue, with each one's share.

### Orders and refunds (`/admin/orders`)

- Every checkout: **paid, failed, refunded**. Tabs by status (`?status=`) and search (`?q=`) over the order id,
  payment reference, customer name/email/phone, product and offer code. The table shows the customer's **email
  and phone number**. An order opens in a dialog with all details.
- **Refund** (`orders.refund`: owner, finance): full amount only, **reason ≥ 5 characters** (kept in the activity
  log), only paid orders, never twice. The access the order gave (**active entitlements whose latest order is this
  one**) is **removed at once**, including days left from earlier purchases of the same product. "Let them keep
  the access" makes it a goodwill refund. If no active access comes from the order (it ended, or a newer purchase
  replaced it), only the money is returned and the dialog says so.
- A user's page lists their orders (for `orders.view`).

### Renewals (`/admin/renewals`, `renewals.ts`)

- Tabs (`?window=`): access **ending in 7 days**, **in 30 days**, and **ended in the last 30 days and not
  renewed** (the user has no newer active access to the same content) — the people worth a win-back offer.
  Removed access is never listed.
- **Send reminder** (one or many): email with a renewal link. **One email per person**, even when several of
  their courses end; restricted accounts and removed access are skipped. Recorded in the activity log with the
  access records it was about, so the list shows **Last reminder** per row.
- **Extend** (one or many): the same N days for all, with the renewal rule (from the later of now / current end).

### Bulk access (`/admin/bulk`, `bulk.ts`, `store/commands/bulkCommands.ts`)

For a coaching batch, a scholarship group or a list from a spreadsheet.

1. **Choose people** (learners only; staff are never changed in bulk): search and tick (**Select all shown** toggles to **Deselect all shown** once everyone shown is ticked), **paste emails** (commas,
   spaces, semicolons or new lines; unknown emails are listed and left in the box), or load a **saved group**.
   The users list can also hand its ticked users over (`/admin/bulk?users=id,id`). At most **500** at a time.
2. **Choose what to do:** give access (N days or until a date, with a label), extend access (N days), remove
   access, and — owners only — restrict (reason required) or lift the restriction.
3. A confirmation says exactly what will happen. Each person is checked with the same rules as a single change;
   the ones that cannot be changed are **skipped with the reason** (restricted account, no access to extend or
   remove, staff, already restricted) and the rest are done. One activity-log line per bulk action.

**Saved groups** (`store/batchesSlice.ts`): a name and a list of users, saved from the chosen people and reusable
later. Deleting a group never changes the people or their access.

### Site settings (`/admin/site`, `site.write`: owner, co-admin, editor)

Writes the site config through `PUT /admin/site/…`; the public site changes at once. Every check lives in `siteRules.ts` (tested in `siteRules.test.ts`) and returns the first problem as a sentence
naming the block and field ("Block 3, slide 2: a countdown needs an end date."). Tabs (`?tab=`):

- **Homepage** (default): add any of 12 block types (menu with hints), edit every text, button, image and list
  item, **duplicate**, **delete**, reorder (up/down), show/hide. Each block (and each carousel slide) has **who sees
  it** (everyone, visitors, logged-in, customers, not-yet-customers), **goals** (e.g. only government-exam
  aspirants) and an optional **show from / hide after** window. **Preview** renders the unsaved page as a visitor,
  member or customer with any goal, on any date. Limits: 30 blocks, 8 slides, link targets `/…` or `https://…`,
  images from the media library or `https://`.
- **Brand & logo:** site name, tagline, logo (header), browser tab icon, colour preset.
- **Announcement:** on/off, message (≤ 140), optional link. **Changing the text gives it a new id**, so it shows
  again to people who closed it.
- **Pop-up offer:** heading, text, coupon code (shown big with Copy), button, picture, delay, audience. Shown once
  per person; **changing the heading or code gives it a new id** so everyone sees the new offer. Never on cart,
  checkout or login pages.
- **Top menu:** up to 8 links, each for everyone, only visitors or only logged-in users.
- **Footer & contact:** about text, email, phone (`tel:` link), WhatsApp (`wa.me` link), address, up to **10**
  social profiles, up to 4 link columns.
- **WhatsApp chat:** on/off, number (empty = the one in Footer & contact), title, greeting, ready message and up to 8
  quick questions with answers.
- **Homepage notes:** each block says who does **not** see it (a goal hero above, chosen goals) and when it is
  scheduled (`blockNotes.ts`), the usual reasons for "I changed it but nobody sees it".
- **Search & sharing:** homepage title (10–70), description (≤ 160) with a Google preview, share picture (`og:image`).
- **Legal pages:** pick terms / privacy / refunds and edit the title and sections; "last updated" is set on save.

Each tab has its own Save and "Undo changes". A form follows changes saved by another admin; with unsaved edits it
keeps them and says that the settings changed elsewhere (`useSyncedDraft`).

### Engagement (bring learners back and keep them)

- **Notifications** (`/admin/notifications`, `site.write`): send a message to learners' bells — everyone, learners
  with an active course, learners who have not bought, optionally only some goals; a live **reach** count
  (`segmentReach`); history with delete. Checks in `engagementRules.ts`.
- **Abandoned carts** (`/admin/carts`, `users.view`; sending needs `access.grant`): learners whose cart waited
  1 h / 1 day / 3 days, with contents and value (`abandonedCarts`, most valuable first). **Send offer**: a one-time
  personal code for the plans in that cart (5–30 % off, 1–14 days) plus a bell message; the row then shows
  "Offer sent".
- **Reviews** (`/admin/reviews`, `content.write`): approve / reject / reply / delete; "Add to homepage" (with
  `site.write`) copies an approved review into the testimonials once.
- **Exam calendar** (`/admin/careers`, `site.write`): search, add, edit and delete exams (application window,
  exam date or TBA, official link, prep course), with how many learners follow each. Dates are picked as India
  dates. (Job alerts were removed.)

### Activity log

Every admin command writes who (name, role), what and when (and, for reminders, bulk actions and refunds, the
records it was about). Owners see it at `/admin/activity` and on the dashboard.

### Layout and screens

- **Sidebar** in groups (Sales, Catalog: Courses and Prompt studio, Learners, Engagement, Settings), showing only what the staff member may open. From
  `lg` it is permanent and **collapses to icons** (tooltips name them) with the top-bar menu button or the « button
  at its foot; the choice is remembered in this browser (`localStorage`, `hooks/useNavCollapsed.ts`). Below `lg`
  it is a drawer.
- Every page uses `AdminPage` + `AdminPageHeader` (compact h1, one-line subtitle, actions that wrap, optional
  back link) and the full width next to the sidebar (`xl` max; settings use `narrow`).
- Tables are compact; less important columns appear only from `lg`/`xl` (`showFrom`), and below `md` every table
  is a card list. Lists with bulk actions have checkboxes and a sticky selection bar.
- The **dashboard** shows revenue today and this month (for `orders.view`), customers, access ending this week
  (→ renewals), users, restricted, published courses and active access, the revenue chart, access ending this week
  and recent activity — each only for staff who may open what is behind it.

## Public API (`index.ts`)

`adminRoutes` only. Everything else loads with the lazy admin chunk.

## Routes (mounted at `/admin` behind `RequireAdmin`; non-staff get a 404)

| Path                                         | Page                          | Permission         |
| -------------------------------------------- | ----------------------------- | ------------------ |
| `/admin`                                     | `DashboardPage`               | any staff          |
| `/admin/revenue` (`?days=90`)                | `RevenuePage`                 | `orders.view`      |
| `/admin/orders` (`?status=&q=`)              | `OrdersPage`                  | `orders.view`      |
| `/admin/courses` (`?status=&q=`)             | `ContentListPage`             | `content.view`     |
| `/admin/free-resources` (`?status=&q=`)      | `FreeResourcesPage`           | `resources.manage` |
| `/admin/free-resources/new`, `/:id`          | `FreeResourceEditorPage`      | `resources.manage` |
| `/admin/courses/new`, `/admin/courses/:id`   | `CourseEditorPage`            | `content.write`    |
| `/admin/prompts`                             | `PromptsAdminPage`            | `content.write`    |
| `/admin/offers`                              | `OffersPage`                  | `products.write`   |
| `/admin/users` (`?filter=&q=`), `/users/:id` | `UsersPage`, `UserDetailPage` | `users.view`       |
| `/admin/renewals` (`?window=7\|30\|ended`)   | `RenewalsPage`                | `access.grant`     |
| `/admin/bulk` (`?users=`)                    | `BulkAccessPage`              | `access.grant`     |
| `/admin/site` (`?tab=`)                      | `SiteSettingsPage`            | `site.write`       |
| `/admin/notifications`                       | `NotificationsAdminPage`      | `site.write`       |
| `/admin/carts`                               | `AbandonedCartsPage`          | `users.view`       |
| `/admin/reviews` (`?status=`)                | `ReviewsAdminPage`            | `content.write`    |
| `/admin/careers`                             | `CareersAdminPage`            | `site.write`       |
| `/admin/team`                                | `TeamPage`                    | `admins.manage`    |
| `/admin/activity`                            | `ActivityPage`                | `admins.manage`    |

The sidebar groups are in `components/layout/navItems.ts`.

## Data and API

- Reads: `GET /bootstrap` returns an `admin` block with only what the signed-in staff member may see (users,
  entitlements, orders, offers, media, groups, carts, broadcasts, reviews, the activity log…).
- Writes: one endpoint per command (see `backend/docs/api/admin.md`, `checkout.md`, `catalog.md`, `cms.md`,
  `careers.md`, `prompts.md`, `reviews.md`, `notifications.md`, `learning.md`). The server returns the same messages
  the rules produce here; commands reject with that message.
- Uploads: `useMediaUpload(files, { isPublic })` sends a multipart `POST /admin/media`; images for the public site
  are public, lesson files are private and open only through a short-lived signed link.
- Staff logins: `LOGIN.md` (repository root). Tests use the test API's `admin@demo.in` and `coadmin@demo.in`.

Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Tests

`rules.test.ts` (team, restriction, grant and upload rules), `sales.test.ts` (revenue by IST day/month,
payment success, top products, renewal rate, order search, pasted emails), `renewals.test.ts` (windows, ended and
not renewed, last reminder), `store/commands/businessCommands.test.ts` (refund removes access / goodwill refund /
no double refund / co-admin cannot refund; one reminder per person; bulk extend; bulk grant skips restricted; bulk
remove skips people without access; only owners bulk-restrict and staff are skipped; groups; announcement id,
menu link check, homepage order and visibility, site settings open to co-admins), `engagement.test.ts` (rules, abandoned carts, a cart offer reaching the learner's bell and checkout, goal reach,
approve-then-promote once, learners refused), `app/router/engagementRoutes.test.tsx` (co-admin sends a cart offer),
`siteRules.test.ts` (links,
images, homepage blocks, footer, SEO, pop-up, legal pages), `app/router/siteSettingsRoutes.test.tsx` (co-admin adds
a FAQ block and it goes live; all tabs), `store/commands/commands.test.ts` (co-admin gives,
extends and removes access; co-admin blocked from team/restrict; promoted member logs in as co-admin;
restricted user cannot log in; course + plans saved together, slug/disable/delete cascade, paid course needs a plan to publish, co-admin sets
prices; Prompt studio prompts and categories; a
personal offer applied once at checkout), `app/router/adminRoutes.test.tsx` (404 for learners, dashboard counts,
sidebar per role, co-admin blocked from Team but allowed site settings, new course and Prompt studio, course list with drafts, editor validation, giving
access through the UI, revenue table view, orders filtered from the URL).
