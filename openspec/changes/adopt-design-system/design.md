## Context

`pta-web` is a React 19 + Vite SPA styled with Tailwind CSS 4. Its theme is still the boilerplate one (`globals.css` with Arial, two CSS variables, and an automatic `prefers-color-scheme` dark mode), and its three pages use raw palette classes (`text-zinc-950`, `text-blue-600`, `dark:*`). `pta-mobile` already has a small token file (`src/styles/tokens.json`: brand, ink, surface, status colors, Barlow, radii) consumed by NativeWind via `theme.extend`, but two of its pairs fail AA: `ink.muted` (#6B7280) on `background` (#F5F5F5) is 4.43:1, and white text on `brand` (#4684C0) is 3.95:1.

There is no customer endpoint in `pta-api` yet, and the visual prototype of the portal lives outside the repository. The architectural choice of design system is recorded in `docs/adr/0001-design-system.md`; the standard itself is described in `/DESIGN.md`. This document covers how the change implements them.

## Goals / Non-Goals

**Goals:**

- Extend Tailwind CSS 4's `@theme` in `globals.css` with the semantic design tokens from `DESIGN.md`, keeping standard Tailwind CSS usage consistent with `pta-mobile`.
- Ship the smallest set of accessible primitives the customer profile needs, in `src/shared/ui`.
- Rebuild the customer profile with them in Brazilian Portuguese (`pt-BR`) and prove AA contrast, labels, and focus with automated tests.

**Non-Goals:**

- Fetching or caching customer data, Zod schemas for a customer API, or editing customer data.
- Dark mode, an application shell (navigation, header), or redesigning other screens.
- Changing `pta-mobile` code.
- Primitives the screen does not use yet (button, dialog, table component); they are specified in `DESIGN.md` and built by the first change that needs them.

## Decisions

### Tokens extend Tailwind's standard `@theme` in `globals.css`

The tokens are declared once as Tailwind 4 `@theme` variables (`--color-*`, `--font-*`, `--radius-*`), which generates the semantic utilities (`bg-surface`, `text-ink-muted`, `rounded-md`) and the CSS variables at the same time while preserving standard Tailwind CSS behavior (matching `pta-mobile`'s `theme.extend`). Values are hex so they map one-to-one to the app's `tokens.json`. The boilerplate `@media (prefers-color-scheme: dark)` override is removed so surfaces stay aligned with the light-theme tokens until a verified dark palette is designed.

- Rejected — resetting `--color-*: initial`: breaks standard Tailwind configuration and diverges from `pta-mobile`'s `theme.extend` setup.
- Rejected — a TypeScript token module that generates CSS: adds a build step for no gain while Tailwind already reads CSS variables.

### Contrast is checked by a unit test that reads the theme

A Vitest test parses the `--color-*` declarations in `globals.css` and computes the WCAG 2.1 contrast ratio for the pairs documented in `DESIGN.md` (text ≥ 4.5:1, input border and focus ≥ 3:1). Changing a token to a failing value breaks the suite immediately, without a browser. The axe scan in Playwright complements it on the rendered screen.

- Rejected — relying only on axe: it checks only what a given screen renders, so an unused but documented pair could regress silently.

### The customer profile is a presentational feature screen fed by fictional data

`src/features/customers` holds the profile component, its types, formatting helpers, and a fixture with fictional data. The route `/prototype/customer-profile`, composed in `src/app`, renders the profile with the fixture. When the customer API exists, a later change adds the endpoint, the Zod schema, and the query, moves the screen to `/customers/:customerId`, and deletes the fixture and the prototype route; the component's props stay the same.

- Rejected — MSW in the browser to fake the API: MSW is reserved for tests in this repository, and inventing an endpoint contract here would pre-empt `pta-api`.
- Rejected — `/customers/:customerId` now: it would accept any id and always show the same fictional customer.

### Receivables filtering is local and pure

Filtering by status and by document-number substring (case-insensitive) runs over the in-memory list, in a pure function owned by the feature. The result count is rendered in a polite live region (`role="status"`) so screen-reader users hear the effect of a filter.

### Formatting uses Brazilian conventions with fixed time zones

Money uses `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })` with non-breaking space normalized to a standard space (`R$ 50.000,00`). The CNPJ is formatted from its 14 digits as `00.000.000/0000-00`. The last synchronization is an absolute timestamp parsed with `parseAbsolute` and formatted as `DD/MM/AAAA HH:mm` in `America/Sao_Paulo`, so every user sees the same Brasília time regardless of the browser's time zone. Due dates are wall-clock values parsed with `parseWallClock` and formatted as `DD/MM/AAAA` in UTC so the calendar day never shifts.

### UI copy is always in Brazilian Portuguese (`pt-BR`)

Because the portal's users are Brazilian sales, finance, and management staff, all on-screen text, labels, statuses, helper texts, and empty states are in Brazilian Portuguese (`pt-BR`), and `index.html` sets `<html lang="pt-BR">` (WCAG 3.1.1). Repository code, identifiers, comments, docs, and test names remain in English (`AGENTS.md`).

### Barlow is self-hosted

`@fontsource/barlow` (weights 400, 500, 600, Latin subset) is imported once in `main.tsx`, so Vite bundles the font files and no request goes to a font CDN. Barlow matches the app; the stack falls back to the system UI font.

## Risks / Trade-offs

- [Adherence to semantic tokens with standard Tailwind] → Keeping Tailwind's default palette means avoiding ad hoc shades (`zinc-*`, `blue-*`) relies on `DESIGN.md`, code review, and automated contrast/axe tests.
- [Owning component code instead of a library] → Each primitive is small and tested; Radix primitives are added only when a widget needs complex keyboard behavior (ADR 0001).
- [Fixture drifts from the future API] → The fixture is typed by the feature's types; the API change replaces it and is the moment to reconcile names.
- [App not yet aligned] → `DESIGN.md` lists the two mobile pairs that fail AA and the token additions; a mobile change applies them.
