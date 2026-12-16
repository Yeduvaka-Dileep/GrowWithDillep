# cms: site settings, homepage and legal pages

Code: `app/modules/cms/` (checks in `rules.py`, a port of the admin screens' `siteRules.ts`).

## Public

| Method | Path                  | Returns                                                                    |
| ------ | --------------------- | -------------------------------------------------------------------------- |
| GET    | `/site/config`        | `{ brand, theme, announcement, menu, footer, seo, popup, homepage, chat }` (cached 60 s) |
| GET    | `/site/pages`         | `LegalPage[]`                                                              |
| GET    | `/site/pages/:slug`   | `LegalPage` (`terms`, `privacy`, `refunds`)                                |

## Admin (permission `site.write`: owner, co-admin, editor)

Each save returns the whole updated site config.

| Method | Path                         | Body                                   | Notes                                                       |
| ------ | ---------------------------- | -------------------------------------- | ----------------------------------------------------------- |
| PUT    | `/admin/site/brand`          | `{ brand, theme }`                     | name ≥ 2 characters; logo and icon must be valid images     |
| PUT    | `/admin/site/announcement`   | `{ announcement }`                     | ≥ 5 characters when on; **new text → new id** (shows again) |
| PUT    | `/admin/site/menu`           | `{ menu }`                             | 1–8 links                                                   |
| PUT    | `/admin/site/homepage`       | `{ sections }`                         | ≤ 30 blocks, at least one visible, every block checked      |
| PUT    | `/admin/site/footer`         | `{ footer }`                           | email, phone, WhatsApp, ≤ 4 columns, ≤ 10 https social profiles|
| PUT    | `/admin/site/seo`            | `{ seo }`                              | title 10–70, description ≤ 160                              |
| PUT    | `/admin/site/popup`          | `{ popup }`                            | **new heading or code → new id** (shows again)              |
| PUT    | `/admin/site/chat`           | `{ chat }`                             | WhatsApp chat: number (empty = the footer's), title, ≤ 8 quick questions |
| PUT    | `/admin/site/pages/:slug`    | `{ page: { title, sections } }`        | "last updated" set by the server                            |

## Rules

- **Links:** a site path (`/courses?x=1#plans`) or a full `https://` address. `javascript:` and other schemes
  are refused, so admins cannot add script links.
- **Images:** `https://`, a site path (uploaded pictures `/api/v1/media/:id/preview`), alt text ≤ 150.
- **Homepage blocks:** each needs a heading; schedules must end after they start; ≤ 6 goals per audience;
  per-type limits (hero ≤ 6 numbers, carousel 1–8 slides and a countdown needs an end date, lists 1–12 items,
  testimonials ≤ 24 with 1–5 stars, stats 1–6 numbers, logos ≤ 24, FAQ questions need answers).
- Errors name the block and field: "Block 3, slide 2: a countdown needs an end date."
