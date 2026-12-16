# Frontend Coding Rules

|                |                                                                                                                        |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Applies to** | Everything in `frontend/`: every feature, component, hook, page and test                                               |
| **Version**    | 1.0 — 2 December 2026                                                                                                  |
| **Stack**      | React 19 · TypeScript 7 · Vite 8 · MUI 9 · React Router 8 · TanStack Query 5 · Redux Toolkit 2 · react-hook-form + zod |
| **Related**    | [../ARCHITECTURE.md](../ARCHITECTURE.md) (system design) · [README.md](README.md) (commands)                           |

**How to read this:** **MUST** = required; a pull request that breaks it is not merged. **SHOULD** = the default;
break it only with a written reason in the PR. **🔒 Lint** = checked automatically by `npm run lint`.

---

## Contents

1. [The six core rules](#1-the-six-core-rules)
2. [Folder structure](#2-folder-structure)
3. [Dependency rules (who may import what)](#3-dependency-rules-who-may-import-what)
4. [Components](#4-components)
5. [Reusable UI kit — wrapping MUI](#5-reusable-ui-kit--wrapping-mui)
6. [Global theme, light & dark mode](#6-global-theme-light--dark-mode)
7. [Responsive & dynamic layout](#7-responsive--dynamic-layout)
8. [State management](#8-state-management)
9. [Data fetching & API](#9-data-fetching--api)
10. [Routing & guards](#10-routing--guards)
11. [Forms & validation](#11-forms--validation)
12. [Styling](#12-styling)
13. [TypeScript](#13-typescript)
14. [Loading, empty & error states](#14-loading-empty--error-states)
15. [Accessibility](#15-accessibility)
16. [Performance](#16-performance)
17. [Security & content protection](#17-security--content-protection)
18. [Naming conventions](#18-naming-conventions)
19. [Testing](#19-testing)
20. [Git, commits & pull requests](#20-git-commits--pull-requests)
21. [Checklists — definition of done](#21-checklists--definition-of-done)
22. [Templates](#22-templates)

---

## 1. The six core rules

| #   | Rule                                                                                                                                                      | Enforced by                                              |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| 1   | **Works on every screen size.** Mobile-first, from 320 px phones to 1920 px+ desktops, with no sideways scrolling.                                        | Review + [§7](#7-responsive--dynamic-layout) test widths |
| 2   | **Dynamic, not hard-coded.** Menus, homepage sections, theme colours, prices and content come from the API (admin-controlled). Layouts adapt to the data. | Review                                                   |
| 3   | **One global theme with light and dark modes.** No hard-coded colours, font sizes or spacing anywhere outside `src/theme/`.                               | Review + [§6](#6-global-theme-light--dark-mode)          |
| 4   | **No file longer than 500 lines of code** (blank lines and comments not counted). Aim for ≤ 250.                                                          | 🔒 Lint `max-lines`                                      |
| 5   | **MUI is used only through our reusable UI kit** in `src/components/ui/`. Features never import `@mui/material` or `@mui/x-*` directly.                   | 🔒 Lint `no-restricted-imports`                          |
| 6   | **Shared components are reusable; each feature owns its own components.** Something used by two or more features moves to `src/components/`.              | Review + [§3](#3-dependency-rules-who-may-import-what)   |

---

## 2. Folder structure

```
src/
├── app/                    # App shell: providers, router, root layout, error boundary
│   ├── providers/          # ThemeProvider, QueryClientProvider, Redux Provider, Snackbar
│   └── router/             # route table, lazy pages, guards
├── theme/                  # ⭐ the ONLY place for colours, typography, spacing, breakpoints
│   ├── tokens.ts           # raw design tokens (brand colours, radius, font families)
│   ├── palette.ts          # light + dark colour schemes
│   ├── typography.ts
│   ├── components.ts       # MUI component default props + style overrides
│   └── createAppTheme.ts   # builds the theme (merges admin brand colours from /site/config)
├── components/             # shared, feature-agnostic, reusable
│   ├── ui/                 # ⭐ UI kit: wrappers around MUI (AppButton, AppTextField, AppDialog…)
│   ├── layout/             # PageContainer, Section, ResponsiveGrid, AppHeader, AppFooter, Sidebar
│   ├── feedback/           # EmptyState, ErrorState, PageSkeleton, QueryView, NotFoundView, RouteFallback
│   └── media/              # CoverImage (image or branded placeholder)
├── features/               # one folder per business feature (see below)
│   ├── auth/  catalog/  checkout/  library/  player/  cms/  admin/
├── store/                  # Redux store setup, root reducer, typed hooks
├── api/                    # API client (openapi-fetch), generated types, query client
│   └── generated/          # ⚠️ generated by `npm run gen:api` — never edit by hand
├── hooks/                  # shared hooks (useDebounce, useBreakpoint, useDocumentTitle…)
├── lib/                    # pure helpers: formatters (₹, IST dates), constants, utils
└── test/                   # test setup, render helpers, msw handlers
```

### 2.1 Inside a feature

Every feature has the same shape. Create only the folders you need.

```
features/catalog/
├── components/             # components used only by this feature
│   ├── CourseCard/
│   │   ├── CourseCard.tsx
│   │   ├── CourseCard.test.tsx
│   │   └── index.ts
│   └── CourseFilters.tsx
├── pages/                  # route-level screens (CoursesPage, CourseDetailPage)
├── hooks/                  # useCourses, useCourseDetail (TanStack Query hooks)
├── api/                    # request functions + query keys for this feature
├── store/                  # Redux slice, if this feature has client state
├── types.ts                # feature-specific types
├── utils.ts                # feature-specific pure helpers
├── routes.tsx              # the feature's route objects (lazy pages)
├── FEATURE.md              # ⭐ core business logic of the feature (required, see §8.3 and §21.2)
└── index.ts                # ⭐ PUBLIC API: the only file other code may import from
```

- A component with tests or sub-parts gets its **own folder**; a small single file can sit directly in `components/`.
- **`index.ts` is the feature's public API.** Export only what other parts of the app need (usually pages, routes and a few hooks).

---

## 3. Dependency rules (who may import what)

```mermaid
flowchart TB
    app["app/<br/>providers · router"] --> features
    app --> shared
    features["features/*<br/>each feature"] --> shared
    features -.->|"only via the other feature's index.ts"| features
    subgraph shared["shared layers"]
        components["components/<br/>ui · layout · feedback"] --> theme["theme/"]
        components --> lib["lib/ · hooks/"]
        store["store/"] --> lib
        api["api/"] --> lib
    end
```

| Rule       |                                                                                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | Shared code (`components/`, `hooks/`, `lib/`, `api/`, `theme/`) **never** imports from `features/`.                                                             |
| **MUST**   | A feature imports another feature **only through its `index.ts`**, never `features/x/components/...`.                                                           |
| **MUST**   | No circular imports. 🔒 Lint `import/no-cycle`                                                                                                                  |
| **MUST**   | Use the `@/` alias for anything outside the current folder: `import { AppButton } from '@/components/ui'`. Relative imports (`./`) only inside the same folder. |
| **SHOULD** | When a component is needed by a second feature, **move it** to `src/components/` (and make it generic) instead of copying it.                                   |

**Import order** (one blank line between groups): React → third-party packages → `@/` aliases → relative
`./` imports → styles/assets. Use `import type` for type-only imports (🔒 Lint).

---

## 4. Components

### 4.1 Size limits

| Item                    | Hard limit                      | Target      | What to do when it grows                  |
| ----------------------- | ------------------------------- | ----------- | ----------------------------------------- |
| Any file                | **500 lines of code** (🔒 Lint) | ≤ 250       | Split it, see below                       |
| Component function body | —                               | ≤ 150 lines | Extract sub-components or a custom hook   |
| Custom hook             | —                               | ≤ 150 lines | Split by responsibility                   |
| Props per component     | —                               | ≤ 10        | Group into objects or split the component |
| JSX nesting depth       | —                               | ≤ 5 levels  | Extract sub-components                    |

**How to split a large component:**

1. **Logic → custom hook** (`useCourseFilters`), leaving the component mostly JSX.
2. **Repeated or separate JSX blocks → sub-components** in the same folder (`CourseCardHeader.tsx`).
3. **Constants, column definitions, schemas → separate files** (`columns.ts`, `schema.ts`).
4. **Pure helpers → `utils.ts`**.

### 4.2 Component rules

| Rule       |                                                                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **MUST**   | Function components only. No class components (except the root error boundary, if needed).                                                                                     |
| **MUST**   | **One component per file**, file named after the component (`CourseCard.tsx` exports `CourseCard`). Small private helpers in the same file are OK.                             |
| **MUST**   | **Named exports only**, no `export default`. (Lazy routes use the pattern in [§10](#10-routing--guards).)                                                                      |
| **MUST**   | Props typed with a `type` named `<Component>Props`, exported.                                                                                                                  |
| **MUST**   | No data fetching inside presentational components. Data comes from a hook in the page or container ([§4.3](#43-page--container--presentational)).                              |
| **MUST**   | No business rules in JSX (price calculation, access checks, date maths). Put them in hooks or `utils.ts`.                                                                      |
| **MUST**   | Every list item has a **stable `key`** from data (an ID), never the array index if items can change. 🔒 Lint                                                                   |
| **MUST**   | No hard-coded user-facing content that the admin should control (menu labels, homepage text, prices).                                                                          |
| **SHOULD** | Accept and forward `sx` (and `className`) on reusable components, so callers can adjust them.                                                                                  |
| **SHOULD** | Keep components pure: same props → same output. Side effects go in `useEffect` or event handlers, and `useEffect` is a last resort (prefer derived values and event handlers). |
| **SHOULD** | Destructure props in the signature and give defaults there: `({ size = 'medium' }: Props)`.                                                                                    |

### 4.3 Page → container → presentational

```mermaid
flowchart LR
    page["Page<br/>(route screen)<br/>reads URL params,<br/>calls feature hooks"] --> container["Section / container<br/>arranges layout,<br/>passes data down"]
    container --> pres["Presentational components<br/>props in → UI out<br/>no fetching"]
    hooks["Feature hooks<br/>TanStack Query · Redux selectors"] --> page
```

- **Pages** live in `features/<x>/pages/`. They get data from hooks and handle loading, empty and error states.
- **Presentational components** only take props and call callbacks (`onSelect`, `onBuy`). They are the easiest to reuse and test.

---

## 5. Reusable UI kit — wrapping MUI

### 5.1 Why

- **One place to change the look.** Changing `AppButton` (or the theme) updates every button in the app.
- **Consistent behaviour.** Loading spinners, confirm dialogs, form error display and accessibility are built in once.
- **Freedom to upgrade.** MUI version changes (as with v7 → v9) touch only `src/components/ui/`.

🔒 **Lint:** `@mui/material` and `@mui/x-*` may only be imported in `src/components/ui/`, `src/theme/` and
`src/app/`. Icons (`@mui/icons-material`) may be imported anywhere.

### 5.2 The kit

Names use the **`App` prefix** so they never clash with MUI names. Everything is exported from
`src/components/ui/index.ts`.

| Group                                                  | Components                                                                                                                   |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| **Layout primitives** (re-exported, no wrapper needed) | `Box`, `Stack`, `Grid`, `Container`, `Divider`                                                                               |
| **Typography**                                         | `AppText` (wraps `Typography`), `AppHeading`, `AppLink` (React Router + MUI link)                                            |
| **Actions**                                            | `AppButton` (with `loading`), `AppIconButton` (requires `aria-label`), `AppMenu`                                             |
| **Inputs**                                             | `AppTextField`, `AppSelect`, `AppCheckbox`, `AppSwitch`, `AppRadioGroup`, `AppDatePicker`, `AppSearchField`, `AppFileUpload` |
| **Form-connected** (react-hook-form)                   | `FormTextField`, `FormSelect`, `FormCheckbox`, `FormDatePicker`: show validation errors automatically                        |
| **Surfaces**                                           | `AppCard`, `AppPaper`, `AppAccordion`, `AppTabs`                                                                             |
| **Overlays**                                           | `AppDialog`, `AppDrawer`, `AppTooltip`, `AppPopover`                                                                         |
| **Data display**                                       | `AppDataGrid` (wraps MUI X DataGrid, switches to cards on mobile), `AppChip`, `AppBadge`, `AppAvatar`, `AppList`             |
| **Feedback**                                           | `AppAlert`, `AppProgress`, `AppSkeleton`, `notify()` (wraps notistack)                                                       |

#### 5.2.1 Built so far

| Entry point             | Exports                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@/components/ui`       | Primitives: `Box`, `Stack`, `Grid`, `Container`, `Divider`, `AppBar`, `Toolbar`, `CardContent`, `CardActions`, `CardMedia`, `CardActionArea`, `List*`, `MenuItem`, `InputAdornment`, `ToggleButton(Group)`, `useMediaQuery`, `useTheme`, `useColorScheme`, `alpha` · Wrappers: `AppButton` (`loading`, **`to`** = in-app link), `AppIconButton` (required `aria-label`, auto tooltip), `AppText`, `AppHeading` (`level` + `look`), `AppLink` (in-app or external), `AppTextField`, `AppSearchField`, `AppSelect`, `AppCheckbox`, `AppSwitch`, `AppCard`, `AppPaper`, `AppAccordion`, `AppTabs`, `AppDialog`, `AppDrawer`, `AppMenu`, `AppTooltip`, `AppChip`, `AppBadge`, `AppAvatar` (initials), `AppAlert` (`title`), `AppCircularProgress`, `AppLinearProgress`, `AppSkeleton`, `notify` |
| `@/components/ui/form`  | `FormTextField`, `FormSelect`, `FormSwitch`, `FormCheckbox`. A **separate entry point** so react-hook-form is only downloaded by pages with forms.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `@/components/ui/table` | `AppDataTable` (compact table from `md`, card list on phones; row click, per-row actions, optional **checkbox selection** for bulk actions, and `showFrom` to show less important columns only from `lg`/`xl`). A **separate entry point** so MUI's Table is only downloaded by pages with tables.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

Still to build: `AppDataGrid` (MUI X, for long server-paginated lists), `AppDatePicker` / `FormDatePicker` (date
fields use `type="date"` for now), `AppFileUpload` (the admin feature has its own `FileDropZone`; move it here when
a second feature needs uploads), `AppRadioGroup`, `AppPopover`.

### 5.3 How every wrapper is written

| Rule       |                                                                                                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **MUST**   | Props **extend the MUI props** (`type AppButtonProps = ButtonProps & { loading?: boolean }`), so every MUI option still works.                                                                         |
| **MUST**   | **Spread the remaining props** (`...rest`) onto the MUI component, so `sx`, `className`, `aria-*`, `data-*` and `ref` pass through. In React 19, `ref` is a normal prop, so no `forwardRef` is needed. |
| **MUST**   | Default look comes from the **theme** (`src/theme/components.ts`: `defaultProps` + `styleOverrides`), **not** from styles hard-coded inside the wrapper.                                               |
| **MUST**   | Adding features only: a wrapper may add props (`loading`, `confirm`) but must not silently change the meaning of MUI props.                                                                            |
| **SHOULD** | Keep wrappers thin (usually < 80 lines).                                                                                                                                                               |

### 5.4 Three levels of customisation

A component can be changed at three levels. Use the **highest level that fits**:

| Level                    | Where                             | Use for                                 | Example                                                          |
| ------------------------ | --------------------------------- | --------------------------------------- | ---------------------------------------------------------------- |
| **1 · Theme**            | `src/theme/components.ts`         | Changes that apply everywhere           | All buttons: no uppercase, 10 px radius                          |
| **2 · Props / variants** | Wrapper props or theme `variants` | Named variations used in several places | `<AppButton variant="contained" color="secondary" size="large">` |
| **3 · `sx`**             | At the call site                  | One-off adjustments                     | `<AppButton sx={{ mt: 2 }}>`                                     |

**MUST NOT:** copy a component to change its look, use the `style` attribute, or use `!important`.

### 5.5 Example

```tsx
// src/components/ui/AppButton/AppButton.tsx
import { Button, CircularProgress, type ButtonProps } from '@mui/material'

export type AppButtonProps = ButtonProps & {
  /** Shows a spinner and disables the button while an action runs. */
  loading?: boolean
}

export function AppButton({
  loading = false,
  disabled,
  startIcon,
  children,
  ...rest
}: AppButtonProps) {
  return (
    <Button
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      startIcon={loading ? <CircularProgress size={16} color="inherit" /> : startIcon}
      {...rest}
    >
      {children}
    </Button>
  )
}
```

```tsx
// In a feature: imports from the kit, never from @mui/material
import { AppButton } from '@/components/ui'

;<AppButton variant="contained" loading={isPending} onClick={onBuy}>
  Buy now
</AppButton>
```

---

## 6. Global theme, light & dark mode

### 6.1 Rules

| Rule       |                                                                                                                                                                                                                  |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | **One theme** built in `src/theme/createAppTheme.ts`, provided once in `src/app/providers`.                                                                                                                      |
| **MUST**   | Both **light and dark** colour schemes are defined, using MUI `colorSchemes` + CSS variables (`cssVariables: { colorSchemeSelector: 'class' }`), so switching modes doesn't flicker or re-render the whole tree. |
| **MUST**   | Users can pick **Light / Dark / System**; the choice persists (MUI stores it in `localStorage`). Default = admin's setting from `/site/config`, falling back to `system`.                                        |
| **MUST**   | **No hard-coded colours** (`#fff`, `rgb()`, `'red'`) outside `src/theme/`. Use palette tokens: `color: 'text.secondary'`, `bgcolor: 'background.paper'`, `theme.vars.palette.primary.main`.                      |
| **MUST**   | **No hard-coded spacing or font sizes.** Use theme spacing (`p: 2` = 16 px) and typography variants (`variant="h4"`, `body2`).                                                                                   |
| **MUST**   | Every colour pair meets **WCAG AA contrast** (4.5 : 1 text, 3 : 1 large text and UI) in **both** modes. Admin brand colours are adjusted automatically by `createAppTheme`.                                      |
| **MUST**   | Every new component is checked in **both modes** before merge.                                                                                                                                                   |
| **SHOULD** | Images and illustrations that look wrong on dark backgrounds get a dark variant or a background.                                                                                                                 |

### 6.2 How the theme is built

```mermaid
flowchart LR
    tokens["tokens.ts<br/>brand defaults · radius · fonts"] --> create["createAppTheme(siteConfig)"]
    site["/site/config (API)<br/>admin-chosen theme, brand colours,<br/>default mode"] --> create
    palette["palette.ts<br/>light + dark schemes"] --> create
    typo["typography.ts<br/>responsive font sizes"] --> create
    comps["components.ts<br/>MUI defaultProps + styleOverrides"] --> create
    create --> provider["ThemeProvider + CssBaseline<br/>(src/app/providers)"]
    provider --> app["Whole app"]
    toggle["ModeToggle (useColorScheme)"] --> provider
```

```ts
// src/theme/createAppTheme.ts (shape)
import { createTheme } from '@mui/material'

export function createAppTheme(brand: BrandSettings) {
  return createTheme({
    cssVariables: { colorSchemeSelector: 'class' },
    colorSchemes: {
      light: { palette: buildPalette('light', brand) },
      dark: { palette: buildPalette('dark', brand) },
    },
    typography,
    shape: { borderRadius: 10 },
    components,
  })
}
```

Admin theme changes (8 presets + custom colours, per the handbook) arrive through `/site/config` and rebuild the
theme at runtime. **No redeploy is needed.**

---

## 7. Responsive & dynamic layout

### 7.1 Breakpoints (MUI defaults; don't invent new ones)

| Key  | From    | Devices                            |
| ---- | ------- | ---------------------------------- |
| `xs` | 0 px    | Phones                             |
| `sm` | 600 px  | Large phones, small tablets        |
| `md` | 900 px  | Tablets (landscape), small laptops |
| `lg` | 1200 px | Laptops, desktops                  |
| `xl` | 1536 px | Large desktops                     |

### 7.2 Rules

| Rule       |                                                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | **Mobile-first.** Write the phone layout first, then add larger breakpoints: `sx={{ p: { xs: 2, md: 4 } }}`.                                                                          |
| **MUST**   | **No horizontal scrolling** at any width ≥ 320 px (data tables scroll inside their own container or switch to cards).                                                                 |
| **MUST**   | **No fixed widths or heights** for layout (`width: 800`). Use `maxWidth`, `%`, `Grid`, `Stack`, `flex`, `minmax()`.                                                                   |
| **MUST**   | Layout uses **`Grid`** (with `size={{ xs: 12, sm: 6, md: 4 }}`), **`Stack`** and **`Container`**: never absolute positioning for page layout.                                         |
| **MUST**   | **Touch targets ≥ 44 × 44 px** on touch screens (buttons, icon buttons, links in menus).                                                                                              |
| **MUST**   | Navigation adapts: full menu on `md+`, drawer/hamburger below `md` (the public site header switches at `lg`, its menu has six links). Admin sidebar collapses to a drawer below `lg`. |
| **MUST**   | Data tables (`AppDataGrid`) show a **card list on `xs`/`sm`**.                                                                                                                        |
| **MUST**   | Images are responsive (`maxWidth: '100%'`, `height: 'auto'`), have `width`/`height` or `aspect-ratio` set (no layout jumps) and use `loading="lazy"` below the fold.                  |
| **MUST**   | Dialogs become **full-screen on `xs`** (`fullScreen` from `useBreakpoint`).                                                                                                           |
| **SHOULD** | Prefer responsive `sx` values over `useMediaQuery`. Use the shared `useBreakpoint()` hook only when the _structure_ changes (different component on mobile).                          |
| **SHOULD** | Typography scales with screen size (`responsiveFontSizes` in the theme), not per component.                                                                                           |

### 7.3 "Dynamic" means data-driven

| Instead of…                                   | Do this                                                                                                                             |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Hard-coding the top menu                      | Render `menu_items` from `/site/config`                                                                                             |
| Hard-coding homepage sections and their order | Map `homepage_sections` (ordered, visible) to a **section registry**: `{ hero: HeroSection, featured_courses: FeaturedCourses, … }` |
| Fixed number of cards per row                 | `Grid` that fills the space and adapts to the item count                                                                            |
| Fixed labels like "Salary"                    | Labels from the category's `behaves_like` setting (from the API)                                                                    |
| Feature switches in code                      | Flags from `/site/config` (e.g. `announcement.enabled`)                                                                             |

### 7.4 Test widths (every page, before merge)

**320 · 375 · 390 · 768 · 1024 · 1280 · 1440 · 1920 px**, in **light and dark mode**, plus browser zoom at 200 %.

---

## 8. State management

### 8.1 Where state goes: decide in this order

```mermaid
flowchart TD
    q1{"Does it come from<br/>the backend?"} -->|yes| tq["TanStack Query<br/>(cache, refetch, invalidate)"]
    q1 -->|no| q2{"Should it survive a refresh<br/>or be shareable as a link?<br/>(filters, page, tab, search)"}
    q2 -->|yes| url["URL search params<br/>(React Router)"]
    q2 -->|no| q3{"Is it form input?"}
    q3 -->|yes| rhf["react-hook-form"]
    q3 -->|no| q4{"Used by one component<br/>or a small subtree?"}
    q4 -->|yes| local["useState / useReducer<br/>(lift up or pass as props)"]
    q4 -->|no| redux["Redux Toolkit slice<br/>(global client state)"]
```

| State               | Tool                | Examples                                                                                                                                                                    |
| ------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server data         | **TanStack Query**  | Courses, library, orders, admin lists, site config                                                                                                                          |
| Shareable UI state  | **URL params**      | Catalog filters, search text, page number, selected tab — use the shared `useUrlFilters` hook (`src/hooks`): typed defaults, debounced search, defaults left out of the URL |
| Form state          | **react-hook-form** | Login, checkout, admin editors                                                                                                                                              |
| Local UI state      | **useState**        | Is this menu open, hover, local toggles                                                                                                                                     |
| Global client state | **Redux Toolkit**   | Auth session (user + in-memory access token), player session (token, watermark, heartbeat), checkout flow step, admin bulk selection, global dialogs                        |

### 8.2 Redux Toolkit rules

Slices live in their feature and **inject themselves** into the store
(`combineSlices().withLazyLoadedSlices()` + `slice.injectInto(rootReducer)` + a `declare module '@/store'`
augmentation), so `src/store` never imports a feature. Selectors come from the injected slice, so they work
even before the slice's first action.

| Rule       |                                                                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | **Never put server data in Redux.** Server data is cached by TanStack Query; copying it into Redux creates two sources of truth.                              |
| **MUST**   | **Don't use RTK Query** (🔒 Lint): TanStack Query is our server-state tool.                                                                                   |
| **MUST**   | Slices live in their feature: `features/<x>/store/<x>Slice.ts`. The store in `src/store/` only combines them.                                                 |
| **MUST**   | Use the typed hooks `useAppDispatch` / `useAppSelector` from `@/store`, never plain `useDispatch` / `useSelector`.                                            |
| **MUST**   | State is **serialisable** (no class instances, functions, Dates; store ISO strings instead).                                                                  |
| **MUST**   | Select the **smallest piece** of state needed; derived data goes through `createSelector`.                                                                    |
| **SHOULD** | Use `createAsyncThunk` only for client-side flows with several steps (login → load profile, refresh token on startup). Ordinary API calls use TanStack Query. |
| **SHOULD** | Name actions as events: `playbackStarted`, `sessionExpired`, not `setValue`.                                                                                  |

---

### 8.3 Bootstrap data in Redux (allowed exception)

The backend (`backend/`, Flask) serves everything the site needs in one call, `GET /api/v1/bootstrap`, and features
keep that data in their Redux slices. Rules:

| Rule       |                                                                                                                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **MUST**   | No hard-coded data. Each slice starts from `fromServer(latestServerData())` and reloads on `serverDataLoaded` (`src/api/serverData.ts`); components and pages never hold server data.                        |
| **MUST**   | Pages read it only through **data hooks** that return the TanStack Query shape (`QueryResult<T>` from `@/lib/query`: `data`, `isPending`, `isError`, `error`, `refetch`), using `useServerQuery`.            |
| **MUST**   | Every write calls the API through `@/api/http`, then dispatches `refreshServerData()` (admin commands do this in `adminCommand`). The endpoints are listed in the feature's FEATURE.md under "Data and API". |
| **MUST**   | Business rules the server owns (access decision, renewal maths) are also pure functions with tests here, for instant messages; the server's answer always wins.                                              |
| **SHOULD** | Data that is not part of the bootstrap (devices, referrals, lesson files) uses TanStack Query directly.                                                                                                      |

This is the **only** allowed exception to "never put server data in Redux" (§8.2).

## 9. Data fetching & API

| Rule       |                                                                                                                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **MUST**   | All requests go through the shared client in `src/api/client.ts` (openapi-fetch + generated types). No direct `fetch`/`axios` calls in features.                                                 |
| **MUST**   | Request and response types come from **`src/api/generated/`** (`npm run gen:api`). Don't redefine API types by hand.                                                                             |
| **MUST**   | Each feature wraps its queries and mutations in **hooks** (`useCourses`, `useBuyCourse`) in `features/<x>/hooks/`. Components never call `useQuery` with inline functions.                       |
| **MUST**   | **Query-key factories** per feature, so cache invalidation is reliable:                                                                                                                          |
|            | `export const courseKeys = { all: ['courses'] as const, list: (f: Filters) => [...courseKeys.all, 'list', f] as const, detail: (slug: string) => [...courseKeys.all, 'detail', slug] as const }` |
| **MUST**   | Mutations **invalidate** (or update) the affected queries on success.                                                                                                                            |
| **MUST**   | The 401 → refresh-token → retry logic lives **only** in the API client, never in features.                                                                                                       |
| **MUST**   | Don't treat the client's view of access as final: show 🔒/✅ from API fields (`access.state`, `access.expires_at`), and handle a 402/403 from the server gracefully.                             |
| **SHOULD** | Sensible defaults: `staleTime` 30 s for lists, 5 min for site config; `retry: 1`; no refetch-on-focus for admin forms.                                                                           |
| **SHOULD** | Prefetch on hover/intent for course cards → detail pages.                                                                                                                                        |

---

## 10. Routing & guards

| Rule       |                                                                                                                                                                                                                                                                                                                                                                      |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | Routes are defined in **one route table** in `src/app/router/`. Features export their route objects from `index.ts`.                                                                                                                                                                                                                                                 |
| **MUST**   | Every page is **lazy-loaded**. The admin area is a separate chunk that regular users never download.                                                                                                                                                                                                                                                                 |
|            | `const CoursesPage = lazy(() => import('@/features/catalog').then((m) => ({ default: m.CoursesPage })))`                                                                                                                                                                                                                                                             |
| **MUST**   | Guards: `RequireAuth` (logged in), `RequireAdmin permission="content.write"`. **Guards are only for UX.** The server checks every request again.                                                                                                                                                                                                                     |
| **MUST**   | Each route area has an **error boundary** and a `Suspense` fallback (`PageSkeleton`).                                                                                                                                                                                                                                                                                |
| **MUST**   | Unknown URLs show a proper 404 page. Logged-out users are sent to login and returned afterwards (`?next=`, same-site paths only).                                                                                                                                                                                                                                    |
| **MUST**   | Public pages stay viewable by visitors, but **any click** sends them to login and back (`VisitorGate`, mounted once by the site layout). Controls that must stay usable for visitors carry `data-guest-ok` (theme switch); dialog close buttons and links to home/login/sign-up/legal are open. Actions still call `useRequireLogin().guard(...)` as a second check. |
| **SHOULD** | Set the page title (and meta description for public pages) per route via `useDocumentTitle`.                                                                                                                                                                                                                                                                         |

---

## 11. Forms & validation

| Rule       |                                                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | Forms use **react-hook-form + zod** (`zodResolver`). One zod schema per form in `schema.ts`; the form type is `z.infer<typeof schema>`. |
| **MUST**   | Fields use the form-connected kit components (`FormTextField`…), which show errors and labels consistently.                             |
| **MUST**   | Server validation errors (422) are mapped back onto the fields (`setError`).                                                            |
| **MUST**   | Submit buttons show `loading` and block double submits.                                                                                 |
| **MUST**   | Every input has a visible label (placeholder is not a label).                                                                           |
| **SHOULD** | Validate on blur, re-validate on change after the first error.                                                                          |
| **SHOULD** | Warn before leaving a page with unsaved changes (admin editors).                                                                        |

---

## 12. Styling

| Rule         |                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **MUST**     | Style with the **`sx` prop** (one-offs) or **`styled()`** (reused styled elements), both using theme tokens.                                                 |
| **MUST NOT** | `style={{…}}` attributes, new `.css` files per component, `!important`, or hard-coded colours/px. (Global CSS is limited to `CssBaseline` and font imports.) |
| **MUST**     | Use theme spacing units: `m: 2`, `gap: 3`, never `margin: '16px'`.                                                                                           |
| **MUST**     | Z-index values come from `theme.zIndex`.                                                                                                                     |
| **SHOULD**   | Keep `sx` objects short; if one is longer than about 10 lines or reused, move it to `styled()` or the theme.                                                 |
| **SHOULD**   | Animations respect `prefers-reduced-motion` and use theme `transitions`.                                                                                     |

---

## 13. TypeScript

| Rule       |                                                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | `strict` mode stays on (plus `noUncheckedIndexedAccess`).                                                                 |
| **MUST**   | **No `any`** (🔒 Lint). Use `unknown` and narrow it, or a proper type.                                                    |
| **MUST**   | No `@ts-ignore`. `@ts-expect-error` only with a comment explaining why.                                                   |
| **MUST**   | Avoid non-null `!`, except for `document.getElementById('root')!`-style cases that are guaranteed.                        |
| **MUST**   | `import type` for types (🔒 Lint).                                                                                        |
| **SHOULD** | `type` for props and unions; `interface` only when extending is needed.                                                   |
| **SHOULD** | Use discriminated unions for state (`{ status: 'loading' } \| { status: 'ready'; data: X }`) instead of several booleans. |
| **SHOULD** | `as const` objects instead of `enum`.                                                                                     |

---

## 14. Loading, empty & error states

Every screen that shows data **MUST** handle all four states with the shared components from `components/feedback`:

| State   | Component                      | Notes                                                                |
| ------- | ------------------------------ | -------------------------------------------------------------------- |
| Loading | `PageSkeleton` / `AppSkeleton` | Skeletons in the shape of the content, not a lone spinner, for pages |
| Empty   | `EmptyState`                   | Explains why it's empty and offers an action ("Browse courses")      |
| Error   | `ErrorState`                   | Friendly message + "Try again" (calls `refetch`)                     |
| Success | the content                    |                                                                      |

- Mutations report results with `notify.success()` / `notify.error()` (notistack).
- Unexpected crashes are caught by route **error boundaries**. Never show a blank page.
- Never show raw server error text or stack traces to users.

---

## 15. Accessibility

Target: **WCAG 2.2 level AA**.

| Rule       |                                                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | Semantic HTML: one `h1` per page, headings in order, `<nav>`, `<main>`, `<button>` for actions, links for navigation. |
| **MUST**   | Everything works with the **keyboard**; focus is always visible; dialogs trap focus and return it on close.           |
| **MUST**   | Icon-only buttons have `aria-label` (`AppIconButton` requires it).                                                    |
| **MUST**   | Images have meaningful `alt` (or `alt=""` if decorative).                                                             |
| **MUST**   | Colour is never the only signal (add text or an icon to status colours).                                              |
| **MUST**   | Contrast AA in both modes ([§6](#6-global-theme-light--dark-mode)).                                                   |
| **MUST**   | Respect `prefers-reduced-motion`.                                                                                     |
| **SHOULD** | A "Skip to content" link on public pages.                                                                             |

---

## 16. Performance

| Rule       |                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | Lazy-load routes and heavy libraries (`hls.js`, DataGrid, date pickers) so they're only downloaded when needed.        |
| **MUST**   | Budget: initial JS for public pages **≤ 250 KB gzipped**. Check the `npm run build` output in PRs that add packages.   |
| **MUST**   | Long lists (> 100 rows) are paginated or virtualised (DataGrid does this already).                                     |
| **MUST**   | Images: responsive sizes, WebP/AVIF from the API, `loading="lazy"` below the fold.                                     |
| **SHOULD** | Use `memo` / `useMemo` / `useCallback` only when a measurement shows a problem. The React Compiler may be added later. |
| **SHOULD** | Select narrow Redux slices and use TanStack Query `select` to avoid unnecessary re-renders.                            |
| **SHOULD** | Debounce search inputs (300 ms) with the shared `useDebounce`.                                                         |

---

## 17. Security & content protection

| Rule       |                                                                                                                                                                                                                                                                                                                                                |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | **Access token in memory only** (Redux), never `localStorage`/`sessionStorage`. The refresh token is an `httpOnly` cookie handled by the browser.                                                                                                                                                                                              |
| **MUST**   | **No secrets in the frontend.** Only `VITE_*` public values (API URL, Razorpay _Key ID_).                                                                                                                                                                                                                                                      |
| **MUST**   | **No `dangerouslySetInnerHTML`** (🔒 Lint `react/no-danger`). Markdown is rendered from **server-sanitised** HTML through one shared `SafeHtml` component, the only allowed exception.                                                                                                                                                         |
| **MUST**   | Never log tokens, playback URLs, keys or personal data to the console (🔒 Lint warns on `console.log`).                                                                                                                                                                                                                                        |
| **MUST**   | Paid lessons (`lessonPolicy` in the learning feature): never expose media URLs in the UI, no download-to-device and no print, watermark always rendered on top (`ProtectedFrame`), block context menu / copy / print shortcuts (`useContentProtection`), stop when the API says access ended. Free course files may be downloaded and printed. |
| **MUST**   | Validate redirect targets (`?next=`) to same-site paths only.                                                                                                                                                                                                                                                                                  |
| **MUST**   | External links use `rel="noopener noreferrer"` (built into `AppLink`).                                                                                                                                                                                                                                                                         |
| **SHOULD** | Hide UI the user can't use (admin buttons without permission), knowing the server enforces it anyway.                                                                                                                                                                                                                                          |

---

## 18. Naming conventions

| Thing                           | Convention                                      | Example                              |
| ------------------------------- | ----------------------------------------------- | ------------------------------------ |
| Component & its file            | `PascalCase`                                    | `CourseCard.tsx` → `CourseCard`      |
| UI-kit wrapper                  | `App` + MUI name                                | `AppButton`, `AppDialog`             |
| Hook & its file                 | `use` + `camelCase`                             | `useCourses.ts`                      |
| Page                            | `…Page`                                         | `CourseDetailPage`                   |
| Props type                      | `<Component>Props`                              | `CourseCardProps`                    |
| Redux slice file                | `<feature>Slice.ts`                             | `playerSlice.ts`                     |
| Query keys                      | `<entity>Keys`                                  | `courseKeys`                         |
| zod schema                      | `<form>Schema`                                  | `loginSchema`                        |
| Other files / folders           | `camelCase` / `kebab-case` folders for features | `formatPrice.ts`, `features/catalog` |
| Constants                       | `UPPER_SNAKE_CASE`                              | `MAX_UPLOAD_MB`                      |
| Booleans                        | `is/has/can/should` prefix                      | `isOwned`, `canEdit`                 |
| Event handler props / functions | `on…` / `handle…`                               | `onBuy` prop, `handleBuy` function   |
| Tests                           | `<name>.test.ts(x)` next to the file            | `CourseCard.test.tsx`                |

---

## 19. Testing

| Rule       |                                                                                                                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **MUST**   | Tests use **Vitest + Testing Library**, and test **behaviour the user sees** (`getByRole`, `getByLabelText`), not implementation details.                                                       |
| **MUST**   | Tests that need data talk to a real throw-away API (`backend/e2e_server.py`, one per worker, started by `scripts/testApiServers.ts`): call `withTestApi()` from `@/test/api`. Never mock hooks. |
| **MUST**   | These always have tests: UI-kit components, guards, the API client's refresh logic, Redux slices and selectors, access badges (🔒 / ✅ / ⏳ expiry), checkout flow, form validation.            |
| **SHOULD** | Every new feature component has at least one test for its main behaviour.                                                                                                                       |
| **SHOULD** | Coverage target: **≥ 80 %** for `components/ui`, `store`, `api`, `lib`; ≥ 60 % overall.                                                                                                         |

**Test helpers.** `renderWithProviders(ui, { route, store, routes })` in `src/test/render.tsx` renders with Redux,
the theme and a memory router. `makeStore()` gives each test a fresh store. `npm test` runs Vitest through
`scripts/vitest.mjs`, which fixes a Windows problem: terminals that start in `c:\…` make every test fail with
"failed to find the current suite".

---

## 20. Git, commits & pull requests

| Rule     |                                                                                                                                           |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **MUST** | `npm run check` passes (typecheck + lint + format + tests) before every commit.                                                           |
| **MUST** | **Conventional Commits**: `feat(catalog): add course filters`, `fix(player): stop on expiry`, `refactor(ui): …`, `chore`, `docs`, `test`. |
| **MUST** | Branches: `feat/<short-name>`, `fix/<short-name>`. No direct pushes to `main`.                                                            |
| **MUST** | One feature or fix per PR; keep PRs small (≲ 400 changed lines where possible).                                                           |
| **MUST** | PR description includes screenshots at **mobile + desktop, light + dark** for any UI change.                                              |
| **MUST** | Never commit `.env` files or generated build output.                                                                                      |

---

## 21. Checklists — definition of done

### 21.1 New reusable (shared) component

- [ ] Lives in `components/ui`, `components/layout`, `components/feedback` or `components/media`; exported from that folder's `index.ts`
- [ ] Props extend the underlying MUI props; `...rest` and `sx` passed through
- [ ] Default look comes from the theme, with no hard-coded colours or sizes
- [ ] Works at 320 px → 1920 px; touch targets ≥ 44 px
- [ ] Looks right in **light and dark** mode; contrast AA
- [ ] Keyboard-accessible, labelled, visible focus
- [ ] Test covering its main behaviour
- [ ] ≤ 500 lines (target ≤ 250)

### 21.2 New feature

- [ ] Folder `features/<name>/` with the standard shape; public API in `index.ts`
- [ ] Uses only `@/components/ui` (no direct MUI imports)
- [ ] Server data through TanStack Query hooks + query-key factory; client state (if any) in a feature slice
- [ ] URL holds filters, search, pagination and tabs
- [ ] Loading, empty, error and success states handled
- [ ] Routes lazy-loaded; guards applied where needed
- [ ] Content that admins control comes from the API, not hard-coded
- [ ] Responsive at all test widths, both colour modes
- [ ] Tests for main flows; `npm run check` passes
- [ ] No file over 500 lines
- [ ] **`FEATURE.md`** written or updated: core business logic, public API, routes, data and API endpoints, tests

---

## 22. Templates

### 22.1 Feature component

```tsx
// src/features/catalog/components/CourseCard/CourseCard.tsx
import { AppButton, AppCard, AppChip, AppText, Stack } from '@/components/ui'
import { formatPrice } from '@/lib/format'
import type { CourseSummary } from '../../types'

export type CourseCardProps = {
  course: CourseSummary
  onOpen: (slug: string) => void
}

export function CourseCard({ course, onOpen }: CourseCardProps) {
  return (
    <AppCard sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Stack spacing={1.5} sx={{ p: { xs: 2, md: 3 }, flexGrow: 1 }}>
        <AppChip label={course.categoryLabel} size="small" />
        <AppText variant="h6" component="h3">
          {course.title}
        </AppText>
        <AppText variant="body2" color="text.secondary">
          {course.shortDescription}
        </AppText>
        <AppText variant="subtitle1">{formatPrice(course.pricePaise)}</AppText>
      </Stack>
      <AppButton fullWidth variant="contained" onClick={() => onOpen(course.slug)}>
        View details
      </AppButton>
    </AppCard>
  )
}
```

### 22.2 Feature query hook

```ts
// src/features/catalog/hooks/useCourses.ts
import { useQuery } from '@tanstack/react-query'
import { fetchCourses } from '../api/courses'
import { courseKeys } from '../api/keys'
import type { CourseFilters } from '../types'

export function useCourses(filters: CourseFilters) {
  return useQuery({
    queryKey: courseKeys.list(filters),
    queryFn: () => fetchCourses(filters),
    staleTime: 30_000,
  })
}
```

### 22.3 Redux slice

```ts
// src/features/player/store/playerSlice.ts
import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

type PlayerState = {
  sessionId: string | null
  watermark: string | null
  status: 'idle' | 'playing' | 'ended'
}

const initialState: PlayerState = { sessionId: null, watermark: null, status: 'idle' }

export const playerSlice = createSlice({
  name: 'player',
  initialState,
  reducers: {
    playbackStarted(state, action: PayloadAction<{ sessionId: string; watermark: string }>) {
      state.sessionId = action.payload.sessionId
      state.watermark = action.payload.watermark
      state.status = 'playing'
    },
    playbackEnded(state) {
      state.status = 'ended'
    },
  },
})

export const { playbackStarted, playbackEnded } = playerSlice.actions
```

### 22.4 Feature public API

```ts
// src/features/catalog/index.ts
export { CoursesPage } from './pages/CoursesPage'
export { CourseDetailPage } from './pages/CourseDetailPage'
export { useCourses } from './hooks/useCourses'
```

---

_Changes to these rules are made by pull request to this file, with the reason in the PR description._
