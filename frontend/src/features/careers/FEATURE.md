# Feature: careers

The **exam calendar** (`/exams`): application windows and exam dates, with search and filters. The admin and
co-admins keep it current at **Admin → Exam calendar** (`site.write`). Job alerts were removed: the exam calendar
covers what learners need.

> **Status:** connected to the API. Exams come from `/bootstrap` (`exams`); reminders are saved with
> `POST /me/exam-reminders/:examId`.

## Core business logic

- An exam has an application window, an exam date (or "to be announced"), the conducting body, the official link (opens in a new tab),
  a goal (category) and optionally the course that prepares for it ("Prepare for it").
- **Phase** (`examPhase`): applications open soon → applications open → exam coming up → exam over (the day after
  the exam). "Closes in N days" shows from 5 days.
- **Search and filters** (`filterExams`, all kept in the URL through `useUrlFilters`):
  `q` (name, conducting body, notes), `goals` (chips), `phase` (stage), `body` (conducting body), `month` (exam
  month, only months that have exams), `finished=1` (show finished exams, hidden by default), `mine=1` (only my
  reminders) and `sort`: `next` (default: open applications first, closing soonest; see `sortExams`),
  `exam_date` (to be announced last) or `name`.
- With no `goals` in the URL the calendar **starts on the learner's goals** (profile, or a visitor's homepage pick).
- **Remind me** (signed in; visitors go to login and come back) follows the exam: its dates appear in the bell
  (notifications feature).
- The homepage block **Upcoming exams** (cms) shows the next exams for the viewer's goals.

## Public API (`index.ts`)

`careersRoutes`, `useExams`, `useExamReminders`, helpers (`examPhase`, `sortExams`, `nextExamDate`, `daysLeft`,
`EXAM_PHASE_LABEL`), types `Exam`, `ExamPhase`, and for the admin `examSaved`, `examDeleted`, `selectReminders`.

## Routes

| Path                                                      | Page               | Access |
| --------------------------------------------------------- | ------------------ | ------ |
| `/exams` (`?q&goals&phase&body&month&finished&mine&sort`) | `ExamCalendarPage` | Public |

## Data and API

`GET /careers/exams` (also in `/bootstrap`), `GET /me/exam-reminders`, `POST /me/exam-reminders/:examId`
(`remindersSaved`); admin `PUT/DELETE /admin/careers/exams/:id`. Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Dependencies

`auth` (user, goals, `useRequireLogin`), `catalog` (categories, course links), shared `useUrlFilters`.

## Tests

`utils.test.ts` (phases, calendar order, search, every filter, sorts); `app/router/engagementRoutes.test.tsx`
(search from the URL, visitors must log in for reminders, `/jobs` is gone).
