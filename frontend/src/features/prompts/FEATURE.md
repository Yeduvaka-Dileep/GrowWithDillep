# Feature: prompts (Prompt studio)

**Prompt studio** (`/prompts`): free AI prompts for learners, next to the exam calendar in the menu. Admins and
co-admins manage them at **Admin → Prompt studio** (`content.write`).

> **Status:** connected to the API. Prompts and categories come from `/bootstrap` (`prompts`).

## Core business logic

- A prompt has a title, a summary, a category (admin-managed, with an emoji), the AI tools it suits ("Any AI",
  ChatGPT, Claude, Gemini, Copilot, Midjourney), tags, a **featured** flag and a status (draft prompts are
  admin-only).
- Four **formats**:
  - `text`: the prompt itself, copied with one click. Parts written as `{{exam name}}` are **blanks**
    (`promptVariables`): "Fill in & copy" opens a dialog with a field per blank and a live preview (`fillPrompt`).
  - `pdf` / `doc`: an uploaded prompt pack the learner downloads.
  - `link`: a document link (Google Docs, Notion…), opened in a new tab (`noopener`).
- Page: gradient hero with live counts and search, a featured carousel, category chips with counts, filters
  (`?q&category&tool&format&sort`, sorts: most used, newest, A–Z) kept in the URL by `useUrlFilters`.
- Every copy/open counts as a **use** (`promptUsed`), which drives "Most used".
- **Visitors** can browse and search everything; copying, filling in, downloading or opening a link sends them to
  log in first and brings them back (`useRequireLogin`).
- Admin rules (`promptProblem`): title 5–100, summary 10–240, a real category, at least one tool, text prompts need
  20+ characters, file formats need a file, links need `https://`, at most 8 tags. Tags are trimmed, lower-cased and
  de-duplicated. A category can be deleted only when no prompt uses it.

## Public API (`index.ts`)

`promptsRoutes`, `useAllPrompts`, `usePromptCategories`, labels (`AI_TOOL_LABEL`, `PROMPT_FORMAT_LABEL`),
`promptProblem`, `promptVariables`, `categoryIdFor`, types, and for the admin `promptSaved`,
`promptDeleted`, `promptCategorySaved`, `promptCategoryDeleted`, `selectPrompts`, `selectPromptCategories`.

## Routes

| Path                                        | Page               | Access                         |
| ------------------------------------------- | ------------------ | ------------------------------ |
| `/prompts` (`?q&category&tool&format&sort`) | `PromptStudioPage` | Public (actions need login)    |
| `/admin/prompts`                            | `PromptsAdminPage` | Admin feature, `content.write` |

## Data and API

`GET /prompts`, `POST /prompts/:id/use` (`promptUsed`), `GET /prompts/:id/file` (signed-in download through
`requestBlob`); admin `PUT/DELETE /admin/prompts/:id`, `POST /admin/prompts/categories`,
`DELETE /admin/prompts/categories/:id`. A prompt's file is a media upload (`fileMediaId`). Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Tests

`utils.test.ts` (blanks, fill-in, filters, counts, validation); `admin/store/commands/commands.test.ts` (co-admin
saves prompts and categories); `app/router/engagementRoutes.test.tsx` (visitors must log in to copy);
`app/router/adminRoutes.test.tsx` (co-admin opens the admin page).
