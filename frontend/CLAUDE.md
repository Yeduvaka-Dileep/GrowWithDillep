# Frontend — instructions for Claude

Before creating or changing any feature, component, hook, page or test in this folder, read and follow
[FRONTEND_RULES.md](FRONTEND_RULES.md). Its checklists (§21) are the definition of done.

Key points (the rules file is authoritative):

- Mobile-first and responsive from 320 px to 1920 px+; content and layout driven by API data, not hard-coded.
- One global theme in `src/theme/` with light and dark modes; no hard-coded colours, spacing or font sizes.
- No file over 500 lines of code (lint-enforced); aim for ≤ 250.
- MUI is used only through the reusable kit in `src/components/ui/` (lint-enforced). Customise via theme → props → `sx`.
- Shared components in `src/components/`; each feature keeps its own components in `src/features/<name>/components/`
  and exposes a public API through `index.ts`.
- Server data: TanStack Query. Global client state: Redux Toolkit (no RTK Query). Shareable UI state: URL params.
- **Server data** (FRONTEND_RULES §8.3): no hard-coded data. `GET /api/v1/bootstrap` fills the feature slices
  (`src/api/serverData.ts`); pages read it only through data hooks that return the TanStack Query shape
  (`QueryResult<T>`, `useServerQuery`). Writes call the API (`src/api/http.ts`), then reload the bootstrap data.
- **Every feature has a `FEATURE.md`** describing its core business logic, public API, routes and the API endpoints
  it uses ("Data and API"). Create it when a feature is completed and update it whenever the logic changes.
- Run `npm run check` before reporting work as done (`npm test` goes through `scripts/vitest.mjs`, which fixes
  Windows drive-letter casing).
