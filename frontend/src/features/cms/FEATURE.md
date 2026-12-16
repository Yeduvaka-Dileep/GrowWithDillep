# Feature: cms

Everything the admin controls about the site itself: brand and theme, announcement bar, menus, footer, the
homepage blocks, and legal pages. It also owns the **site layout** (header, navigation, footer) that wraps every
public page.

> **Status:** connected to the API. The site config and legal pages come from `/bootstrap` (`site`,
> `legalPages`); until it loads, the slice holds `EMPTY_SITE_CONFIG`. Owners, co-admins and editors change
> everything at **Admin → Site settings** (`/admin/site`, see the admin FEATURE.md), which saves with
> `PUT /admin/site/…`.

## Core business logic

### Site config drives the site, with no hard-coded content

`SiteConfig = { brand, theme, announcement, menu, footer, seo, popup, homepage, chat }`:

- **Brand name** appears in the header, drawer and footer, and in every tab title ("Page · Brand"). An optional
  **logo** sits before it in the header; the **favicon**, meta description and `og:` share tags follow the admin's
  settings (`useSiteHead`).
- **Theme**: one of 7 presets or `custom` colours. `AppThemeProvider` builds the MUI theme from it. Every brand
  colour is **contrast-checked** (WCAG AA 4.5:1) for both light and dark mode, so an admin cannot choose an
  unreadable colour. Light/dark is the **user's** choice (toggle, default = device setting, remembered).
- **Announcement bar**: on/off, message and optional link. A visitor can dismiss it for the browser session. The
  admin changes its `id` to show a new announcement to people who dismissed the old one.
- **Menu and footer links** have an `audience`: `everyone` (default), `guests` (e.g. Log in / Sign up) or
  `members` (e.g. My Library). The active page is highlighted (`aria-current="page"`); `/` matches only the home page.

- **Footer:** up to 10 social profiles (they wrap on small screens).
- **WhatsApp chat** (`WhatsAppChat`): a button fixed in the bottom right corner of every public page, open to
  visitors too. It greets, answers the admin's quick questions itself, and opens the admin's WhatsApp
  (`whatsappUrl`) with a ready message. It is hidden when switched off or when no number is set (its own, else the
  footer's). There is no WhatsApp Business API and no cost: a person answers on WhatsApp.
- **Always current:** `LiveUpdates` (`src/app/providers`) asks every 15 seconds whether something changed, so an
  admin's save shows on pages that are already open.
- **All goals = everyone** (`normalizeSite`): a block, slide or pop-up with every goal ticked is also shown to people
  who have not chosen a goal.

### Homepage = ordered, personalised list of blocks

Every block (and every carousel slide) has `visible`, an **audience** (`who`: everyone, guests, members, customers,
non_customers; plus optional **goals** = catalogue category ids) and an optional **schedule** (`startsAt`, `endsAt`).
`sectionsFor(sections, viewer, now)` (in `utils.ts`, tested) decides what a viewer sees:

- hidden, not-yet-started and ended blocks are skipped; blocks for another audience or other goals are skipped;
- **only the first matching hero is shown** (one h1). The admin puts goal heroes first, e.g. "Crack SSC, Railways
  and State exams" for `cat_govt`, then the general hero for everyone else;
- the **goal picker** shows only to viewers with no goals; **"Picked for your goal"** only to viewers with goals;
- a carousel keeps only its matching, in-window slides, and disappears if none are left.

The viewer (`useSiteViewer`) = guest or member, customer (has an active entitlement), and goals from `useInterests`
(the learner's profile, or what a visitor picked in the goal picker, kept in this browser). Picking a goal re-orders
the page at once; a member's pick is saved to their profile. With no hero shown, a visually hidden h1 (brand name)
keeps the heading outline valid.

| Type                  | Content                                                                                                                                                                                                                                                                                                               |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hero`                | eyebrow, heading (h1) + optional highlight line in the brand colour, subheading, 1–2 buttons with an icon and arrow, optional picture (portrait cut-out on a brand-colour shape), up to 6 numbers with icons (social networks in their own colours) in a card across the foot, wave underneath; text rises in on load |
| `promo_carousel`      | slides: title, text, badge, button, picture, tone, **live "From ₹" price** of a course, **countdown**                                                                                                                                                                                                                 |
| `featured_courses`    | catalogue courses marked featured                                                                                                                                                                                                                                                                                     |
| `recommended_courses` | courses for the viewer's goals that they do not own yet (hidden when none)                                                                                                                                                                                                                                            |
| `upcoming_exams`      | next exam dates for the viewer's goals with "Remind me" (careers; hidden when none)                                                                                                                                                                                                                                   |
| `goal_picker`         | "What are you preparing for?" category chips                                                                                                                                                                                                                                                                          |
| `highlights`          | items with an icon from a fixed set                                                                                                                                                                                                                                                                                   |
| `testimonials`        | stories with photo, 1–5 stars, show/hide per story; carousel or grid                                                                                                                                                                                                                                                  |
| `stats`               | numbers that **count up** when scrolled into view                                                                                                                                                                                                                                                                     |
| `logos`               | scrolling **marquee** of logos or names                                                                                                                                                                                                                                                                               |
| `image_banner`        | wide picture with text and optional button                                                                                                                                                                                                                                                                            |
| `faq`                 | expandable questions                                                                                                                                                                                                                                                                                                  |
| `cta`                 | coloured band with one button                                                                                                                                                                                                                                                                                         |

Adding a block type means: a type in `types.ts`, a component in `components/home/`, a case in
`HomeSectionRenderer`, `SECTION_LABEL`/`SECTION_HINT`/`newSection` in `utils.ts`, and its admin editor. TypeScript
fails the build if a case is missing.

**Motion** (`src/components/motion`): `Reveal` (fade-up on scroll), `CountUp`, `Carousel` (scroll-snap, swipe,
arrows, dots, keyboard; autoplay pauses on hover/focus/hidden tab; no pause button; it scrolls only sideways inside its own track and
never widens the page) and `Marquee`. All of them
switch off for `prefers-reduced-motion`.

The demo homepage no longer includes the **stats** ("Learners trust us") and **logos** ("Our learners got selected
in") blocks; the block types still exist and an admin can add them back from Site settings → Homepage.

### Pop-up offer

`PromoPopup` opens after `delaySec` for its audience, **once per person per offer id** (`localStorage`
`popup_seen_<id>`), never on cart/checkout/login/register/welcome pages. The coupon code has a Copy button.

### Legal pages

Admin-managed pages at `/legal/:slug` (terms, privacy, refunds) with a "last updated" date. The refund policy text
matches the business rule: **a refund ends access immediately**.

### Layout behaviour

- Header is sticky: logo and name, menu (Home, Courses, Free resources, Exam calendar, Prompt studio, My Library for
  members), the notification bell (signed in), cart and account menu. Header, footer and announcement are hidden
  when printing.
- From `lg` it shows the inline menu and theme toggle (six links need the room); below `lg` a menu button opens a
  right-side drawer, which also holds the theme toggle.
- **Visitors see every page, but any click goes to log in** (`VisitorGate` from auth): buttons, links, menu,
  filters, chips and fields send them to `/login?next=<page>` and back. Open: Log in / Sign up, home and legal
  links, the theme switch and dialog close buttons.
- "Skip to content" link, a top progress bar while a lazy page loads, scroll restoration between pages.

## Public API (`index.ts`)

`SiteLayout`, `SiteImg`, `HomePreview` (admin preview), `useSiteConfig`, `useLegalPages`, `cmsRoutes`; block helpers
`newSection`, `newSlide`, `newSectionId`, `duplicateSection`, `SECTION_LABEL`, `SECTION_HINT`, `EVERYONE`; `selectSiteConfig`; and the types.
The slice has no actions of its own: it is filled only from the server's answer.

## Routes

| Path           | Page        | Access                          |
| -------------- | ----------- | ------------------------------- |
| `/`            | `HomePage`  | Public                          |
| `/legal/:slug` | `LegalPage` | Public; unknown slug → 404 view |

## Data and API

`GET /site/config`, `GET /site/pages`, `GET /site/pages/:slug` (all in `/bootstrap` too); admin
`PUT /admin/site/{brand,announcement,menu,homepage,footer,seo,popup,chat}` and `PUT /admin/site/pages/:slug`.
Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Dependencies

`catalog` (course grids, prices, categories), `auth` (account menu, link audience, goals), `library` (is the viewer
a customer), `cart` (header cart button), `careers` (upcoming exams block) and `notifications` (header bell for
signed-in learners). No feature depends on cms except the
app shell (layout and theme).

## Tests

`utils.test.ts` (audience, schedule, personalisation of the demo homepage, carousel slides, countdown, duplicate),
`app/router/homeRoutes.test.tsx` (a visitor picks "Government exams" and gets the government hero and picked
courses; a learner with government and banking goals sees their hero and the banking offer), `routes.test.tsx`.
