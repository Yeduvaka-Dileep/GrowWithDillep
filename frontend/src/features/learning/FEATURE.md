# Feature: learning

The **course player** (`/learn/:slug`) and **My downloads** (`/downloads`). It applies the platform's content rule:
free course files can be downloaded and printed; paid course files stay inside the learner's account.

> **Status:** connected to the API. The player asks for each lesson's file with
> `GET /learn/:slug/lessons/:lessonId` (`hooks/useLessonFile.ts`, refreshed every 4 minutes) and gets a
> short-lived signed link; PDFs open in the page, other files in their viewer. Saved downloads use
> `/me/downloads`.

## Core business logic

### The content rule (`lessonPolicy`)

| Course | Learner                        | Open | Download to device | Print | Save to account |
| ------ | ------------------------------ | :--: | :----------------: | :---: | :-------------: |
| Free   | signed in                      |  ✅  | ✅ (not articles)  |  ✅*  |        —        |
| Paid   | access (owned/expiring/admin)  |  ✅  |         —          |   —   |       ✅        |
| Paid   | no access, lesson is a preview |  ✅  |         —          |   —   |        —        |
| Paid   | no access / access ended       |  —   |         —          |   —   |        —        |

(*) PDFs, documents, images and articles.

### Paid content protection

- `ProtectedFrame` draws a **watermark** (viewer's email, phone and the time) over the lesson, so a leak is
  traceable.
- `useContentProtection` blocks right-click, copy, cut, drag and the **Ctrl/Cmd + P / S / U** shortcuts
  (`isBlockedShortcut`).
- **Printing is blocked**: print CSS hides the content and prints a notice instead.
- Honest limit: a browser cannot stop screenshots or a camera. The real protection is on the server: paid files are
  only streamed (encrypted HLS) or shown as page images, never as the original file.

- **YouTube lessons** (`youtubeId` from the server → `YouTubePlayer`): no watermark (YouTube forbids covering the
  player), no download. Anyone who may watch can find the video on YouTube, so use uploads for private content.

### "Download" for paid courses = save to the account

- **Save to my account** keeps the lesson in **My downloads** (`/downloads`). Nothing is written to the device.
- A saved lesson opens only inside the site, in the protected viewer, and **only while access lasts**
  (`downloadState`: `available` / `expired` / `locked`). When the course duration ends, it shows "Access ended" and
  a Renew link; it opens again after renewal.

### Free course downloads

`downloadLessonFile` saves the original file (from the signed download link, free courses only). Print opens
the browser print dialog for printable kinds.

## Public API (`index.ts`)

`learningRoutes`, `lessonPolicy`, `downloadState`, types `LessonPolicy`, `SavedDownload`, `DownloadState`.

## Routes

| Path                        | Page               | Access                                     |
| --------------------------- | ------------------ | ------------------------------------------ |
| `/learn/:slug` (`?lesson=`) | `CoursePlayerPage` | Signed in; locked lessons show Buy / Renew |
| `/downloads`                | `DownloadsPage`    | Signed in                                  |

## Data and API

`GET /learn/:slug/lessons/:lessonId` → `{ fileUrl, downloadUrl, watermark, … }` (the server checks access on every request;
links expire), `GET /files/:token`, `GET/POST /me/downloads`, `DELETE /me/downloads/:id`. Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Dependencies

`catalog` (course, lessons, kinds), `library` (access decision), `auth` (user for the watermark), shared
`lib/download.ts`.

## Tests

`utils.test.ts` (policy table, download states, blocked shortcuts, watermark).
