---
change_id: adopt-design-system
date: 2026-12-01
status: shipped
owners: [Luis Miguel]
tags: [design-system, ui, accessibility, tailwind, mobile, customers]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/archive/2026-12-04-adopt-design-system/
---

# Adopt DistriLux dark-first design system and rebuild portal and mobile foundations

## Objective

Establish a unified dark navy (`#081428`) and electric gold (`#F2B705`) visual and accessibility standard for the DistriLux portal (`pta-web`) and mobile app (`pta-mobile`) matching 100% of the approved `Portal web · navegável` reference, record the architectural decision in ADR 0001, document all tokens and components in `/DESIGN.md`, ship the full accessible UI primitive catalog, prove the standard across rebuilt portal screens and a live design-system showcase, and align `pta-mobile` to the exact same token vocabulary.

## Change made

- Updated `/DESIGN.md` and `docs/adr/0001-design-system.md` (and fixed the duplicate index row in `docs/adr/README.md`) to specify the complete dark navy & electric gold palette, 55 WCAG 2.1 AA contrast guarantees, `Barlow` + `Barlow Semi Condensed` typography scale, expanded radius scale (`4 / 6 / 10 / 12 / 14 / 9999 px`), atmospheric surfaces, focus/reduced-motion rules, complete component catalog, Brazilian Portuguese (`pt-BR`) copy rules, and mobile token alignment.
- Replaced 100% of `pta-web/src/shared/styles/globals.css` with the dark-first Tailwind 4 `@theme` tokens (`color-scheme: dark`), ambient dot-grid canvas (`.ds-canvas`), gradient cards (`.ds-card`), featured gold KPI card (`.ds-kpi-featured`), frosted glass card (`.ds-glass`), sticky frosted topbar (`.ds-topbar`), deep navy sidebar (`.ds-sidebar`), modal backdrop (`.ds-overlay`), 2 px solid gold `:focus-visible` rule, animations, and `@media (prefers-reduced-motion: reduce)`.
- Installed `@fontsource/barlow-semi-condensed` (`5.3.0`) alongside `@fontsource/barlow` (`5.3.0`) in `pta-web`, self-hosting `Barlow` (400, 500, 600, 700) and `Barlow Semi Condensed` (500, 600, 700) in `src/main.tsx` with zero external font CDN calls, and updated `index.html` with `<body class="ds-canvas">` and `<title>Portal DistriLux</title>`.
- Built and adapted 100% of the portal reference UI primitives in `pta-web/src/shared/ui/`: `BrandMark`, `AppShell`, `PageHeader`, `Button`, `Card`, `KpiCard`, `Badge`, `Banner`, `DescriptionList`, `FormField`, `TextField`, `SelectField`, `TextareaField`, `ProgressBar`, `Tabs`, `SegmentedControl`, `Spinner`, `SyncStatus`, `Timeline`, `Dialog`, and `Toast`.
- Rebuilt `CustomerProfile` and `ReceivablesSection` with the dark navy layout, two-column elevated credit summary with `ProgressBar` utilization meter, uppercase section kickers, search-icon filter field, monospace document numbers, condensed tabular currency amounts, and dark-navy table styling; added `PortalShell`, rebuilt `HomePage` (hero split + glass card), `NotFoundPage`, `RouteErrorPage`, and added `/prototype/design-system` interactive showcase route.
- Aligned `pta-mobile` to the exact same dark navy & electric gold design system: updated `src/styles/tokens.json` (preserving `colors.background` as `#081428` string), `app.json` (`userInterfaceStyle: "dark"`, `#081428` splash and adaptive icon backdrop), `src/providers/app-providers.tsx` (`Barlow_700Bold`, light `StatusBar`, dark background), `src/app/index.tsx`, `Button` (all 5 variants), and added shared `Badge`, `Card`, `Banner`, and `ProgressBar` components with full unit and WCAG AA token contrast tests.

## Resulting behavior

- Every documented foreground/background token pair passes WCAG 2.1 AA contrast checks (`>= 4.5:1` for text, `>= 3:1` for control boundaries and keyboard focus), enforced automatically on both `pta-web` (57 assertions) and `pta-mobile` (20 assertions).
- Opening `/` presents the dark navy DistriLux hero and frosted welcome card linking to `/prototype/customer-profile` and `/prototype/design-system`.
- Opening `/prototype/customer-profile` renders the customer profile inside the portal `AppShell` (dark navy gradient sidebar, frosted sticky topbar with live ERP `SyncStatus`, elevated credit card with `ProgressBar`, identification/contact cards, and filterable receivables table with polite `role="status"` live count).
- Opening `/prototype/design-system` showcases every primitive interactively (KPI cards, ERP online/offline switcher, buttons, badges, banners, timeline, forms, progress bars, tabs, modal dialog with `Escape` dismissal, and floating toast).
- `pta-mobile` starts with dark navy native chrome, light status bar, `Barlow` 400–700, and shared dark-first components matching the web token names and hex values.

## Impact

- **Routes and HTML (`pta-web`):** Rebuilds `/`, `/prototype/customer-profile`, error and 404 screens, adds `/prototype/design-system`, and applies `.ds-canvas` to `index.html`.
- **Styling (`pta-web` & `pta-mobile`):** Replaces 100% of legacy light-theme tokens (`#F5F5F5`, `#4684C0`, `#2F5F8F`) with the dark navy (`#081428`) and electric gold (`#F2B705`) token system across both clients with zero raw Tailwind palette classes.
- **Dependencies:** Adds `@fontsource/barlow-semi-condensed` (`5.3.0`) to `pta-web/package.json` and `pta-web/pnpm-lock.yaml`. It is needed for the semi-condensed face used by page titles, KPI values, and monetary figures, and it is self-hosted like `@fontsource/barlow` (no CDN request). Money in the customer types is modeled as integer cents (ADR-0002); `formatBrl` divides by 100 only for display. No new dependency added to `pta-mobile`; updating `pta-mobile/app.json` (`userInterfaceStyle` and splash/adaptive-icon background color) requires a new native build for installed mobile binaries.
- **APIs and security:** No backend request is made; no secret or real customer data is committed.

## Validations executed

### `pta-web`

- `pnpm format:check` — passed (`All matched files use Prettier code style!`).
- `pnpm verify` — passed:
  - `pnpm typecheck` (`tsc --noEmit`) — exit code `0`.
  - `pnpm lint` (`eslint .`, including architecture boundaries and kebab-case/no-barrel checks) — exit code `0`.
  - `pnpm test` (`vitest run`) — `20 passed (20)` test files, `140 passed (140)` tests (57 WCAG AA/token tests, 22 UI primitive tests, 11 customer profile tests, 4 router tests, 1 route-error test, plus lib/architecture/skills suites).
  - `pnpm spec:validate` (`openspec validate --all --strict --no-interactive`) — `✓ change/adopt-design-system` (`Totals: 1 passed, 0 failed (1 items)`).
  - `pnpm skills:check` — `✓ 7 skills citi-* espelhadas em .claude/skills/.`.
- `pnpm test:coverage` — passed (`20 passed (20)` files, `140 passed (140)` tests; `All files`: `95.66%` statements, `89.13%` branches, `90.90%` functions, `95.63%` lines; `shared/lib`: `100%` across all metrics; `shared/ui`: `99.16%` statements, `90.04%` branches, `100%` functions, `99.15%` lines).
- `pnpm build` (`pnpm typecheck && vite build`) — passed (`✓ built in 814ms`, bundling all 14 `Barlow` and `Barlow Semi Condensed` Latin font assets cleanly).
- `pnpm test:datetime-timezones` — passed (`1 passed (1)` / `4 passed (4)` in both `UTC` and `America/Maceio`).
- Playwright E2E specs (`e2e/customer-profile.spec.ts`, `e2e/application.spec.ts`) updated to cover `/prototype/design-system` as well; local Chromium execution remains blocked on this host by missing OS library `libnspr4.so` (requires `playwright install-deps chromium` or CI runner).

### `pta-mobile`

- `pnpm format:check` — passed (`All matched files use Prettier code style!`).
- `pnpm verify` — passed:
  - `pnpm typecheck` (`tsc --noEmit`) — exit code `0`.
  - `pnpm lint` (`eslint . --max-warnings=0`) — exit code `0` (`0` warnings).
  - `pnpm test` (`jest`) — `6 passed (6)` test suites, `51 passed (51)` tests (including 20 WCAG AA token checks and shared component suites).
  - `pnpm test:tooling` — `18 passed, 0 failed`.
  - `pnpm spec:validate` & `pnpm skills:check` — passed.
- `pnpm test:coverage` — passed (`6 passed (6)` suites, `51 passed (51)` tests; `All files`: `89.15%` statements, `93.33%` lines; `shared/components`: `100%` statements/functions/lines).

## Related artifacts

- Proposal: `openspec/changes/archive/2026-12-04-adopt-design-system/proposal.md`
- Specifications: `openspec/specs/customers/spec.md`, `openspec/specs/design-system/spec.md`
- Design: `openspec/changes/archive/2026-12-04-adopt-design-system/design.md`
- Tasks: `openspec/changes/archive/2026-12-04-adopt-design-system/tasks.md`
- Related ADR: `docs/adr/0001-design-system.md` (ADR-0001)
- Design specification: `/DESIGN.md`

## Usage

Run `pnpm dev` inside `pta-web/` and open:

- `http://localhost:5173/` — DistriLux dark navy hero welcome screen
- `http://localhost:5173/prototype/customer-profile` — Customer profile prototype inside the portal `AppShell`
- `http://localhost:5173/prototype/design-system` — Interactive catalog of all design system tokens and primitives

Run `pnpm start` (or `pnpm web`) inside `pta-mobile/` to preview the aligned mobile theme and shared components.

## Implementation notes

- Updating `pta-mobile/app.json` (`userInterfaceStyle: "dark"` and `#081428` splash/adaptive-icon background) requires a fresh native build for installed mobile binaries.
- When backend customer and order endpoints are added to `pta-api`, replace `sampleCustomer` and prototype routes with TanStack Query hooks and Zod validation while keeping all `src/shared/ui` primitives intact.
