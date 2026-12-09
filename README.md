# Ektazept ERP — Next.js (full React recreation)

A from-scratch **Next.js 16 (App Router)** recreation of the vanilla-JS [ektaZ-demo](https://github.com/gghsff07-sudo/ektaZ-demo) ERP. Every page, layout, and interaction was rebuilt as idiomatic React — no vanilla module files are reused.

**The entire dashboard lives under `/admin`** (`/admin` redirects to `/admin/dashboard`). The root route `/` is intentionally empty.

## Run

```bash
npm install
npm run lint       # ESLint (eslint-config-next, core-web-vitals)
npm run dev        # http://localhost:3000/admin
```

Production:

```bash
npm run build      # prerenders all 28 routes (SSG)
npm start
```

## Architecture

```
app/
  layout.js                 # fonts via next/font (Figtree/JetBrains Mono/Caveat,
                            #  self-hosted), metadata template
  page.js                   # empty root
  not-found.js
  admin/
    layout.js               # AdminShell + the 8 module stylesheets
    page.js                 # redirect → /admin/dashboard
    [module]/
      page.js               # generateStaticParams + generateMetadata + <Suspense>
      loading.js            # shape-matched skeleton per module
components/
  shell/
    AdminShell.jsx          # app shell: sidebar state, shortcuts, palette, toasts, modals
    Sidebar.jsx             # 11 nav sections, active item from URL (next/navigation)
    CommandPalette.jsx      # Ctrl+K, fuzzy scoring, recents in localStorage
    NotificationsPanel.jsx  # store-derived bell + dropdown (overdue/pending/unassigned)
    ModuleLoader.jsx        # 28 × next/dynamic wrappers — one chunk per module
  modules/                  # 28 view components (one per route)
  ui/                       # ModalProvider, Field, ItemEditor, DropdownMenu,
                            # ToastHost, primitives, SVG charts, skeletons
lib/
  store.js                  # useSyncExternalStore + localStorage write-through,
                            # server snapshot = seeds → real SSR HTML
  seeds.js                  # demo datasets (ported 1:1)
  modules.js                # registry: nav, metadata, dynamic imports
  format.js / csv.js / validation.js / toast.js / social.js
                            # social.js: platform registry + share intents + clipboard
```

### Next.js patterns used

- **App Router** with a `[module]` dynamic route covering all 28 modules
- **Server Components**: every route is a server component that renders the module (SSG via `generateStaticParams`), so full HTML ships in the response — verified: KPI values, tables, and the revenue chart SVG are all in the server HTML
- **next/dynamic code splitting**: each module view is its own chunk, lazily fetched on route visit
- **Suspense + loading.js**: shape-matched skeletons (KPI/table/cards/generic) while a chunk streams in
- **generateMetadata**: per-module `<title>` + description (`"Invoices · Ektazept ERP"`)
- **Client Components** only where interactivity demands it (shell, views)
- **useSyncExternalStore**: the data store subscribes React to localStorage-backed collections; mutations re-render every mounted view — no manual reload anywhere
- **next/navigation**: `usePathname`/`useRouter` drive the sidebar active state, command palette, and cross-module links

### From vanilla to React — what replaced what

| Vanilla demo | This recreation |
| --- | --- |
| `ERPApp.loadModule()` + `innerHTML` | URL-driven routes + React views |
| `window.erpApp.navigate/reload` | `useRouter().push()` + store subscription |
| `Modal.form/confirm/detail` (DOM) | `ModalProvider` context, focus-trapped |
| `Toast` (DOM stack) | `lib/toast` pub/sub + `ToastHost` |
| `Storage.load/save` + reload | `useCollection()` — live, SSR-safe |
| `FormUtils.field()` string builders | `<Field>` components + validation |
| skeleton renderers | `loading.js` + `next/dynamic` `loading:` |
| per-module `.innerHTML` charts | `<LineChart>` / `<PieChart>` / `<BarChart>` components |

All 28 modules are feature-complete ports: CRUD with modals, line-item editors with live totals, kanban drag & drop (Leads, Sales, Tasks), the week/month calendar with conflict warnings, the print-ready invoice document, trial balance, payroll runs, reports with CSV export, settings with backup/reset, and the command palette. Marketing also ships social post management: draft/schedule/publish posts for Facebook, Instagram, LinkedIn, X, YouTube, and TikTok, with each platform's real share dialog (or caption copy where no web intent exists), a 1:1 / 4:5 image attachment with generated cover styles, link or upload sources and a live crop preview, plus individual per-platform analytics (reach, likes, comments, shares, clicks per network) on every post — card strips, a reach-mix bar, and a per-post insights dialog.

Demo data seeds on first visit and persists in `localStorage`; the server renders the same seed data so SSR and client match.

## Verified

- `npm run lint` — 0 errors, 0 warnings (ESLint 9 flat config, eslint-config-next/core-web-vitals)
- `npm run build` — all 28 routes prerender (SSG)
- 47/47 automated checks: every route renders, invoice/customer create with live totals, persistence after reload, kanban DnD, palette navigation, notifications, sidebar collapse, mobile 390px (no overflow, off-canvas menu), print PDF contains the created invoice, zero console errors
- Code splitting confirmed (per-module chunks) and skeletons appear during navigation
- Visual QA passed: dashboard, invoice document, leads board, calendar week view
