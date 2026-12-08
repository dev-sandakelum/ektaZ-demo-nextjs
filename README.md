# Ektazept ERP — Next.js

Next.js (App Router) port of the vanilla-JS [ektaZ-demo](https://github.com/gghsff07-sudo/ektaZ-demo) ERP.

**The entire dashboard lives under `/admin`** (`/admin` redirects to `/admin/dashboard`). The root route `/` is intentionally empty.

## Run

```bash
npm install
npm run dev        # http://localhost:3000/admin
```

Production:

```bash
npm run build
npm start
```

## Routes

| Route | Module |
| --- | --- |
| `/admin/dashboard` | Dashboard (KPIs, revenue chart, activity) |
| `/admin/analytics` | Analytics |
| `/admin/crm` · `/admin/leads` · `/admin/sales` · `/admin/marketing` | Sales & CRM |
| `/admin/orders` · `/admin/inventory` · `/admin/purchasing` | Operations |
| `/admin/accounting` · `/admin/invoices` · `/admin/payments` | Finance |
| `/admin/projects` · `/admin/tasks` · `/admin/calendar` | Projects |
| `/admin/employees` · `/admin/attendance` · `/admin/payroll` · `/admin/leave` | HR |
| `/admin/subscriptions` · `/admin/plans` | SaaS & Subscriptions |
| `/admin/tickets` · `/admin/knowledge` | Support |
| `/admin/reports` | Reports |
| `/admin/organization` · `/admin/settings` · `/admin/help` | System & Help |

## Architecture

The 27 feature modules from the original demo (`src/components/js/modules/*.js`) are **reused unmodified**. Each module exposes:

- `render()` → HTML string
- `init()` → event binding (runs after the HTML is in the DOM)

`app/admin/layout.js` is the ported shell (sidebar, floating actions, command palette, notifications). It re-implements the original `ERPApp` controller on top of the Next router:

- URL is the source of truth: `/admin/<module>` → module load
- `window.erpApp.navigate(module)` → `router.push('/admin/<module>')` (used by modules, dashboard links, notifications, command palette)
- `window.erpApp.reload()` → re-runs `render()` + `init()` after data changes

State persists in `localStorage` via the original `Storage` wrapper (`src/components/js/utils/storage.js`), which seeds demo data on first access — no backend required.

## Differences from the vanilla demo

- Shell rebuilt as a Next.js client layout; modules/components/utils copied 1:1.
- Print/PDF export of invoices works the same (browser print → A4).
- The skeleton loaders of the SPA were dropped (server routes render instantly); the module entrance animation is kept.
