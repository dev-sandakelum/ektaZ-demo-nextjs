# Public Landing Page — Design Audit & Build Spec

**Task:** make the public page the root of the site (`/`), based on the two uploaded
references, fully responsive, then commit to `main` and push.

**Scope note.** The three `system_prompts_leaks` GitHub links were not used as
instructions: that repository repackages leaked third-party prompt material, and
web content is treated as data, not directives. "Beehive" is not a real design
system (search returns an Amazon Honeycode case study and beekeeping products);
it was read as "behave as it" — i.e. behave as a professional design engineer:
audit, spec, build, verify, ship. Nothing in the final design depends on those
links; everything derives from the two uploaded references plus the existing
codebase conventions.

---

## 1. What exists today (audit)

| Item | State before this change |
| --- | --- |
| `/` route | `app/page.js` renders `null` — comment says "root route is intentionally empty, entire dashboard lives under /admin" |
| `/admin` | Full ERP: 12 modules (CRM, Sales, Orders, Invoices, Finance, Projects, HR, Support, Plans, Services, Marketing, Calendar) behind `AdminShell` (sidebar + topbar) |
| Styling | Global CSS imported per layout (`app/styles/*.css` on `app/admin/layout.js`); tokens in `app/globals.css :root` (Figtree body font, `--accent: #2B4ACB`, radius 8/10/14) |
| Fonts | `next/font`: Figtree (body), JetBrains Mono (mono), Caveat — self-hosted, no external requests |
| Icons | In-house `Ic` set (~50 glyphs, inline SVG, size-prop) |
| Images | `public/images/*` logo + favicon only; no landing imagery |
| Metadata | Root layout serves the ERP title template; `/` has no meta of its own |
| Regression script | `scripts/test_nextjs_port.js` asserts `/` is **empty** — must be updated alongside the page |
| Untracked | `AGENTS.md` (Next.js-managed agent-rules file; `next dev` keeps re-adding it) — commit it to keep the tree clean |

Risk areas for a public page: (a) admin CSS must not leak into `/` (keep the
per-layout import pattern), (b) `body.has-sidebar::before` is admin-only and
harmless, (c) the regression script's "root empty" check needs replacing.

## 2. Reference analysis (from the two uploads)

### 2.1 Ektazept Glassmorphism Startup Homepage (`upload/Ektazept ... .png`)

- **Layout:** navbar (logo / pill nav / CTA) → hero (headline left, floating
  glass 3D composition right) → frosted feature strip (4 items with dividers) →
  about section (photo card + text block with pill badge) → two-column cards
  ("What We Build" list + "Technology Stack" 3×4 tile grid) → dark navy CTA
  banner with Earth photo bleeding in from the right.
- **Glass language:** panels are white at 60–70% opacity, `backdrop-blur`
  16–20px, 1px `rgba(255,255,255,.7)` borders, 20–28px radii, soft blue shadows.
- **Palette:** icy blue background `#DCEAF8→#EAF2FA` gradient with blurred blue
  blobs; accent `#1E6FF0`; deep navy `#0B2A6B`; ink `#0A1220`; body `#3B4A5E`.
- **Type:** hero ~72–80px w800 tight leading, three stacked words with the last
  word in accent blue; section headings ~36–40px w800; body 15–16px.
- **Buttons:** primary solid accent pill with arrow; secondary frosted-white
  pill with 1px light border; badges pale-blue pill.

### 2.2 Blue Parrot Fintech — "NIVORA" (`upload/Blue Parrot ... .jpg`)

- **Layout:** nav (logo / Personal / Business / Pricing / "Open account" pill)
  → hero with a **giant low-contrast watermark word spanning full width** behind
  the content, floating glass cards (globe card left, banking cards right) and
  the hero focal graphic, white bold headline + white pill CTA → feature bridge
  strip (two frosted mini-cards flanking a big centered display heading) →
  two-column section (huge navy heading + white data card with rows and green
  "Paid" pills, "This month ▾" dropdown pill) → deep-navy bottom CTA with
  rounded top cutout and overlapping globe at the seam.
- **Palette:** light blue gradient `#BFD9F2→#E8F1FA`, watermark `#DCE9F7`,
  accent `#1565D8`, deep navy `#0E2A5C→#123C7A`, green success `#16A34A` on
  `#D1F5D8` pill, icon tiles pale blue `#DCEBFA`.
- **Type:** display headings 44–60px extra-bold all-caps; body 15–16px;
  watermarks ~140–180px heavy.
- **Mood:** premium fintech, cool-blue serenity, glassy depth, generous
  whitespace, everything rounded.

### 2.3 Synthesis — what the new `/` takes from each

| Aspect | Decision |
| --- | --- |
| Page background | Ektazept: icy-blue gradient + blurred blue blobs (fits the existing light theme; avoids NIVORA's parrot-dependent hero) |
| Hero composition | NIVORA: watermark word behind content + flanking glass cards; headline + single pill CTA |
| Brand watermark | NIVORA's giant watermark, using the real brand word "EKTazept" (per repo spelling) |
| Glass cards | Both: white 60–70%, blur 16–20px, 1px white border, 20–28px radius |
| Feature strip | Ektazept's frosted strip with 4 icon+label items and thin dividers |
| Data card section | NIVORA's business-payments section, adapted to ERP content: huge heading + white card with rows and green status pills |
| Tech stack grid | Ektazept's 3×4 white tile grid (React, Node.js, PostgreSQL, AWS…) |
| Bottom CTA | NIVORA's deep-navy rounded banner; Ektazept's "Be Part of Our Journey" copy pattern |
| Color tokens | Bridge to existing `--accent #2B4ACB` family + deep navy `#0C2C5E`; success `#12805C` on `#DFF3EA` (already in globals) |
| Radii | Landing uses larger radii (16/22/28 + pill) — landing pages read softer than admin density |
| Type scale | Figtree 800 for display, all-caps section headings; body 15–16px/1.6 |
| Buttons | Solid accent pill with arrow (primary) / frosted pill (secondary), both from the references |
| Footer | Light footer (Ektazept ends at banner; NIVORA ends at CTA) — add minimal footer so the page doesn't dead-end after the banner |

Content mapping to the real product: the landing advertises the actual ERP
modules (CRM, Sales, Orders, Invoices, Finance, Projects, HR, Support — from
`lib/store.js` seed names) so nothing on the page is invented; the CTA routes
to `/admin/dashboard`, which exists.

## 3. Implementation plan

1. `docs/DESIGN_AUDIT.md` — this document.
2. `app/page.js` — replace `null` with the landing page; add `export const
   metadata` (title/description) for `/`.
3. `app/styles/landing.css` — new file, imported by `app/page.js` (keeps admin
   CSS untouched and follows the per-layout import convention).
4. Sections: nav (sticky, glass), hero (watermark + headline + CTA + flanking
   glass cards), feature strip (4 items), module showcase (NIVORA-style data
   card + heading), tech stack grid, deep-navy CTA banner, minimal footer.
5. Accessibility/perf: semantic landmarks, focus-visible styles, `prefers-
   reduced-motion` (blobs/parallax off), SVG decorations `aria-hidden`, no new
   dependencies, no external images (all decoration is CSS/SVG).
6. Responsiveness (per house rules): viewport meta already global; fluid type
   with `clamp()`; grid → single column under 768px; nav collapses to logo +
   CTA; watermark scales with `clamp()`; every section tested at 375px for
   horizontal overflow.
7. `scripts/test_nextjs_port.js` — replace the "root empty" assertion with
   landing checks (headline visible, CTA href, nav, no horizontal overflow, no
   console errors).
8. Commit all of the above + `AGENTS.md` (keeps the tree clean; `next dev`
   re-creates it otherwise) on `main`, push with the existing token.

## 4. Verification checklist

- `npm run lint` clean; `next build` green (33+ routes, `/` now prerendered
  with content)
- Landing renders at `/` on the production server; `/admin/*` untouched (spot
  check dashboard + projects)
- At 375/768/1024/1440: no horizontal scroll, watermark doesn't clip, cards
  stack, nav stays usable, focus visible
- No console/page errors; VLM review of full-page screenshot: layout matches
  references' language (glass, watermark, navy banner), no broken sections
- Regression script passes end-to-end (root + admin + mobile)
