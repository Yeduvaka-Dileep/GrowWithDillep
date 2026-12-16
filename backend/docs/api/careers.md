# careers: exam calendar

Code: `app/modules/careers/routes.py`.

| Method | Path                               | Who                    | Body / returns                                   |
| ------ | ---------------------------------- | ---------------------- | ------------------------------------------------ |
| GET    | `/careers/exams`                   | public (cached 60 s)   | `Exam[]`                                         |
| GET    | `/me/exam-reminders`               | signed in              | `examId[]` I follow                              |
| POST   | `/me/exam-reminders/:examId`       | signed in              | toggles "Remind me" → `examId[]`                 |
| GET    | `/admin/careers/reminders`         | `site.write`           | `{ examId: followers }`                          |
| PUT    | `/admin/careers/exams/:id`         | `site.write`           | `Exam` (create or update) → `Exam`               |
| DELETE | `/admin/careers/exams/:id`         | `site.write`           | `{ ok }` (reminders are removed too)             |

`Exam = { id, name, conductingBody, categoryId, applyStartsAt, applyEndsAt, examDate | null, officialUrl, courseId, notes }`.

## Rules

Name ≥ 3 characters; conducting body required; applications must close after they open; the exam date (or
`null` = to be announced) is on or after the closing date; the official link is a full `https://` address.
Filtering and sorting happen in the browser (the list is small).
