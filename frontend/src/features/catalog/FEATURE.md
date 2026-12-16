# Feature: catalog

The public catalogue in two parts: **paid courses** (`/courses`, with plans and prices) and **free resources**
(`/free-resources`, a separate module with its own search and filters; the old `/free-courses` address redirects
there). Also the course detail page (curriculum,
instructor, plans or free resources) and the products/prices that unlock paid courses.

> **Status:** connected to the API. Courses, products, categories and sections come from `/bootstrap`
> (`catalog`); hooks in `hooks/useCatalog.ts` return the TanStack Query result shape (`useServerQuery`).
> Lists are filtered and sorted in the browser (the catalogue is small).

## Core business logic

### Free and paid courses

- A **course** is a resource in the tree (`/sec_courses/<courseId>/`) of one of two types (`visibility`):
  - `public` = **free course**: anyone can open it; a signed-in learner can **download its files to their device
    and print them** (learning feature).
  - `paid` = **paid course**: sold through plans. Its files open **only inside the learner's account**
    (protected viewer, no device download, no print) and stop opening when access ends.
- `courseType(course)` / `isFreeCourse(course)` map visibility to `free` / `paid`.
- A **product** sells exactly one paid course (`kind: course`). It is created and updated by the admin course
  editor together with the course; there is no separate products screen and no pass.
- A product has one or more **prices (plans)**. Each price has an amount in **paise** (integer, never floats), an
  optional "compare-at" original price, and a validity: **N days** or a **fixed end date** ("until exam day"). One
  price can be marked **recommended** ("Best value"); it is pre-selected.

### Lessons (any format)

Modules → lessons. A lesson's kind follows its uploaded file: video, audio, PDF, document (Word, slides, sheets,
text), image or **other file** (`file`: zip, epub, csv…), or an **article** (text written in the editor,
`lesson.text`). `lesson.file` holds the upload's name, type and size (`LessonFile`); the real API never returns a
file URL for paid content. A video lesson can have a `youtubeUrl` instead of a file; the server sends it only to
content staff. Free resources may lack any field (no category, instructor…): cards and pages hide empty parts. `resourceCounts` gives "2 PDFs · 3 videos" for cards.

### Who sees what in lists

- `/courses` lists **published paid courses** only (`filterCourses`); free resources have `/free-resources`
  (`filterFreeCourses`). Admins also see drafts, marked "Draft". Recommendations mix free and paid.
- Prices are shown only for paid courses the viewer cannot already open; owned courses show the access badge
  instead. Free course cards show "Free · download & print" and what they include.

### Which plans a course page offers (`productsUnlocking`)

Every **active product whose resources cover the course path** (in practice the course's own product). Buying from
the course page goes to `/checkout/<priceId>`. The amount is never passed in the URL; checkout looks it up.

### "From ₹…" price

The **lowest price** of all products that unlock the course (`lowestPrice`). The same value drives the price sorts.

### The call-to-action panel

Free resources show `FreeCoursePanel` (chip "Free resource"): what is included, **Start learning**, and "Download and print allowed".
Paid courses show `PurchasePanel`, driven by the access decision from the library feature:

| Access                      | Panel shows                                                                                  |
| --------------------------- | -------------------------------------------------------------------------------------------- |
| `owned` / `expiring`        | "You have access until …" + **Continue learning**; when expiring, the plans titled **Renew** |
| `expired`                   | "Your access has ended on …" + plans + **Renew now**                                         |
| `locked` / `login_required` | Plans + **Buy now** (visitors are sent to log in first and brought back)                     |
| `admin`                     | Admin access + **Start learning**                                                            |

A caption states the rule: paid lessons open in the account only; no download to the device and no printing.
Continue / Start learning open the course player `/learn/:slug` (learning feature). Renew links use `#plans`.

### Admin editing (admin feature)

The slice has write actions the admin commands dispatch after checking permissions: `courseSaved`,
`courseStatusChanged`, `courseDeleted` (also detaches the course from its product, which goes off sale) and
`productSaved` (the course editor saves the course and its plans in one command).
A **Disabled** course (`status: archived`) is not listed and its page is a 404 for everyone except admins.

### Curriculum

The curriculum shows each lesson's kind icon (`LessonKindIcon`), length (minutes or pages), a **Preview** chip for
free preview lessons, and a lock icon on lessons the viewer cannot open. Lessons the viewer may open are links to the
player (`/learn/:slug?lesson=`); the plan panel also has **Open free preview**. Visitors log in first.

### Filters (kept in the URL so they can be shared)

Free resources: `?q=&category=&level=&format=&sort=` (`format` = has a lesson of that kind; sorts `popular`,
`newest`, `rating`, `title`).

Paid courses: `?q=&category=&level=&sort=` with sorts `recommended` (default: the viewer's goals first, then popular; see
`recommendCourses`), `popular` (learners), `newest`, `rating`, `price_low`, `price_high`.
Unknown values in a hand-edited URL are ignored. The search box updates the URL after 300 ms of no typing.
Default values are left out of the URL.

### Personalisation, cart, wishlist and reviews

- `useRecommendedCourses(limit, { onlyGoals })` = courses for the viewer's goals they cannot already open (owned,
  expiring or admin views are left out). Used by the homepage, the dashboard and the welcome step.
- The plan panel has **Add to cart** next to Buy now; paid cards and the course page have a wishlist heart.
  Visitors who press any of them go to log in first (`useRequireLogin`).
- The course page ends with **Learner reviews** (reviews feature); buyers (`owned`, `expiring`, `expired`) may write
  one.

## Public API (`index.ts`)

`CourseGrid`, `PriceTag`, `LessonKindIcon`, `useCourse`, `useFeaturedCourses`, `useRecommendedCourses`, `useCategories`, `useCoursesByIds`,
`useFromPrices`, `usePricesDetails`, `recommendCourses`, `usePriceDetails`, `catalogRoutes`, `selectPriceDetails`,
`selectResourceIndex`, `validityLabel`, `courseRef`, `sectionRef`, `courseStats`, `courseLessons`, `courseTarget`,
`courseType`, `isFreeCourse`, `resourceCounts`, `productsUnlocking`,
`LEVEL_LABEL`, `LESSON_KIND_LABEL`, `COURSE_STATUS_LABEL`; for the admin feature the selectors
`selectCourses`, `selectProducts`, `selectCategories`, `selectSections` and the write actions above; types `Course`,
`CourseModule`, `CourseStatus`, `CourseType`, `CourseVisibility`, `Lesson`, `LessonFile`, `LessonKind`, `Level`, `Product`, `ProductKind`, `Price`,
`PriceDetails`, `Category`, `Section`.

## Routes

| Path                                                | Page                | Access                                              |
| --------------------------------------------------- | ------------------- | --------------------------------------------------- |
| `/courses` (`?q&category&level&sort`)               | `CoursesPage`       | Public (paid courses)                               |
| `/free-resources` (`?q&category&level&format&sort`) | `FreeResourcesPage` | Public                                              |
| `/courses/:slug` (`#plans`)                         | `CourseDetailPage`  | Public; hidden/draft courses are 404 for non-admins |

## Data and API

`GET /catalog`, `GET /catalog/courses/:slug`, `GET /catalog/prices/:priceId`; admin `POST /admin/courses`,
`PUT /admin/courses/:id`, `PATCH /admin/courses/:id/status`, `DELETE /admin/courses/:id`. Module and lesson ids are
only unique inside one course (the server gives a new id to one that another course already uses). Lesson files
are stored as `mediaId`; the player asks the server for a short-lived link. Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Tests

`CourseCard.test.tsx` covers the link, the starting price, and "Owned" replacing the price. `app/router/routes.test.tsx`
covers the paid list (drafts and free courses hidden), URL filters, and plan selection linking to checkout.
`utils.test.ts` covers free/paid split, free filters and resource counts.
