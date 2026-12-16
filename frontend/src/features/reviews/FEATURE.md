# Feature: reviews

Course reviews by **buyers only**, moderated by staff, with the best promoted to the homepage.

## Core business logic

- **Who can review:** learners whose access state for the course is `owned`, `expiring` or `expired` (bought now
  or before; `canReview`). Admin views, previews and free courses do not count. One review per learner per course;
  **editing sends it back to the approval queue**.
- **Checks** (`reviewProblem`): 1–5 stars, 20–1000 characters, no links.
- **Nothing is public until approved.** The course page ("Learner reviews") shows the average, a 5→1 star
  breakdown, approved reviews newest first (5 at a time) with "Verified purchase" and the team's public reply, and
  the learner's own status (waiting / published / not published).
- Reviewers are shown as first name + initial (`shortName`).
- **Admin → Reviews** (`content.write`): Waiting / Published / Rejected tabs; approve, reject, reply, delete. With
  `site.write`, **Add to homepage** copies an approved review into the first testimonials block (creating one if
  needed) — once per review.

## Public API (`index.ts`)

`CourseReviews` (used by catalog's course page), `useCourseReviews`, `canReview`, `reviewProblem`, `summarize`,
`submitReview`, `shortName`; for the admin `selectReviews`, `reviewModerated`, `reviewReplied`, `reviewPromoted`,
`reviewDeleted`.

## Data and API

`GET /reviews` (also in `/bootstrap`), `PUT /courses/:courseId/reviews/me` (`submitReview`; the server re-checks
the purchase); admin `GET /admin/reviews`, `POST /admin/reviews/:id/{moderate,reply,promote}`,
`DELETE /admin/reviews/:id`. Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Dependencies

`auth` only (catalog passes `canReview`).

## Tests

`utils.test.ts`, `admin/engagement.test.ts` (approve then promote once), `app/router/engagementRoutes.test.tsx`
(a buyer writes a review that waits for approval).
