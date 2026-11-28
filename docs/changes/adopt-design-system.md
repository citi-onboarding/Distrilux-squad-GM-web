---
change_id: adopt-design-system
date: 2026-11-27
status: in-progress
owners: [Luis Miguel]
tags: [design-system, ui, accessibility, tailwind, customers]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/adopt-design-system/
---

# Adopt DistriLux design system and rebuild the customer profile prototype

## Objective

Establish a shared visual and accessibility standard for the DistriLux portal (`pta-web`) and app (`pta-mobile`), record the architectural choice in an ADR, document the tokens and components in `/DESIGN.md`, and prove the standard on a rebuilt customer profile prototype screen with WCAG 2.1 AA contrast, labelled fields, and Brazilian Portuguese (`pt-BR`) on-screen copy.

## Change made

- Recorded the design system choice in `docs/adr/0001-design-system.md` (in-repository, token-based design system on Tailwind CSS, shared with `pta-mobile` at the token and convention level without cross-project code imports) and indexed it in `docs/adr/README.md`.
- Created `/DESIGN.md` at the repository root defining the color tokens, contrast guarantees, Barlow typography roles, spacing and radius scales, global `:focus-visible` rule, built and specified components, Brazilian Portuguese (`pt-BR`) UI copy and Brazilian formatting rules, accessibility checklist, and the mobile alignment guide.
- Extended Tailwind CSS 4's `@theme` in `src/shared/styles/globals.css` with all DistriLux semantic tokens while keeping standard Tailwind utilities intact, removed the boilerplate dark-mode override on `:root`, added the global 2 px `:focus-visible` indicator in `brand-dark`, and self-hosted Barlow (weights 400, 500, and 600) via `@fontsource/barlow` imported in `src/main.tsx`.
- Updated `index.html` to `<html lang="pt-BR">` so the document language matches all user-facing screen copy (WCAG 3.1.1).
- Added domain-independent accessible primitives in `src/shared/ui/`: `Card`, `Badge`, `DescriptionList`, `FormField` (with `(obrigatório)` required indicator), `TextField`, and `SelectField`.
- Built the customer profile prototype feature in `src/features/customers/` (`CustomerProfile`, `ReceivablesSection`, Brazilian formatters using `parseWallClock` and `parseAbsolute`, pure receivables filtering, and fictional Brazilian customer fixture `Mercado Boa Vista`) mounted at `/prototype/customer-profile`.
- Migrated `HomePage`, `NotFoundPage`, and `RouteErrorPage` to the semantic design tokens and Brazilian Portuguese on-screen copy, and added a link from `/` to `/prototype/customer-profile`.
- Added automated WCAG 2.1 AA contrast tests (`src/shared/styles/design-tokens.test.ts`), field accessibility tests, customer profile behavior tests, route tests, and Playwright + axe specs (`e2e/customer-profile.spec.ts`, `e2e/application.spec.ts`).
- Documented the design system convention in `AGENTS.md`.

## Resulting behavior

- Every documented foreground/background token pair passes WCAG 2.1 AA contrast checks (`>= 4.5:1` for text, `>= 3:1` for control boundaries and keyboard focus), enforced by unit tests against `globals.css`.
- Navigating to `/prototype/customer-profile` renders the customer profile in Brazilian Portuguese (`pt-BR`) with trade name (`Mercado Boa Vista`) as `<h1>`, status text badge (`Ativo`, `Bloqueado`, or `Inativo`), labelled identification, credit summary in BRL (`R$ 50.000,00`), contact data, and last ERP synchronization time in Brasília time (`27/11/2026 21:40`).
- Receivables are listed in a semantic table with document number, UTC wall-clock due date (`DD/MM/AAAA`), tabular right-aligned amount in reais, and text status badge (`Em aberto`, `Vencido`, or `Pago`), accompanied by a `role="status"` live count announcement (`3 títulos`).
- Filtering receivables by `Situação` and/or case-insensitive `Número do título` narrows the list together, updates the live count announcement (`1 título` / `0 títulos`), and displays `"Nenhum título encontrado para os filtros selecionados."` when no row matches.
- Every form control has a visible associated `<label>`, helper text wired through `aria-describedby`, `(obrigatório)` markers in label text, error alerts with `aria-invalid="true"`, and a visible 2 px solid keyboard focus indicator.

## Impact

- **Routes and HTML:** Adds `/prototype/customer-profile`, links to it from `/`, updates `index.html` to `lang="pt-BR"`, and aligns `HomePage`, `NotFoundPage`, and `RouteErrorPage` on-screen copy to Brazilian Portuguese.
- **Styling:** Replaces the boilerplate theme and automatic dark-mode `:root` override in `globals.css` with the verified light palette tokens while keeping standard Tailwind CSS utilities available.
- **Dependencies:** Adds `@fontsource/barlow` (`5.3.0`) to `pta-web/package.json` and `pta-web/pnpm-lock.yaml` for self-hosted typography with no external font CDN calls.
- **APIs and security:** No backend request is made; no secret or personal data is committed (fictional fixture only).
- **Mobile (`pta-mobile`):** No mobile files are modified in this change; `/DESIGN.md` documents the token adjustments required in a future mobile change.

## Validations executed

- `pnpm format:check` — passed (`All matched files use Prettier code style!`).
- `pnpm verify` — passed:
  - `pnpm typecheck` (`tsc --noEmit`) — exit code `0`.
  - `pnpm lint` (`eslint .`, including architecture boundaries and kebab-case/no-barrel checks) — exit code `0`.
  - `pnpm test` (`vitest run`) — `16 passed (16)` test files, `86 passed (86)` tests (including 22 WCAG AA contrast/token tests, 4 field accessibility tests, 11 customer profile tests, 3 router tests, and 1 route-error test).
  - `pnpm spec:validate` (`openspec validate --all --strict --no-interactive`) — `✓ change/adopt-design-system` (`Totals: 1 passed, 0 failed (1 items)`).
  - `pnpm skills:check` — `✓ 7 skills citi-* espelhadas em .claude/skills/.`.
- `pnpm test:coverage` — passed (`16 passed (16)` files, `86 passed (86)` tests; `All files`: `98.86%` statements, `93.02%` branches, `98.18%` functions, `98.85%` lines; `shared/lib`: `100%` across all metrics; `shared/ui`: `100%` statements/functions/lines, `93.54%` branches).
- `pnpm build` (`pnpm typecheck && vite build`) — passed (`✓ built in 986ms`, bundling the 6 Barlow Latin font assets cleanly).
- `pnpm test:datetime-timezones` — passed (`1 passed (1)` / `4 passed (4)` in both `UTC` and `America/Maceio`).
- `./node_modules/.bin/playwright test e2e/customer-profile.spec.ts` — **blocked by local OS environment**: `pnpm build` and `vite preview` succeeded, but Chromium failed to launch due to missing system library `libnspr4.so` (`error while loading shared libraries: libnspr4.so: cannot open shared object file`). Requires `playwright install-deps chromium` on this host or CI runner with Chromium system dependencies.

## Related artifacts

- Proposal: `openspec/changes/adopt-design-system/proposal.md`
- Specifications: `openspec/changes/adopt-design-system/specs/customers/spec.md`, `openspec/changes/adopt-design-system/specs/design-system/spec.md`
- Design: `openspec/changes/adopt-design-system/design.md`
- Tasks: `openspec/changes/adopt-design-system/tasks.md`
- Related ADR: `docs/adr/0001-design-system.md` (ADR-0001)
- Design specification: `/DESIGN.md`

## Usage

Run `pnpm dev` inside `pta-web/` and open `http://localhost:5173/prototype/customer-profile` (or click **Ver protótipo da ficha do cliente** on the home page).

## Implementation notes

- When the customer endpoint exists in `pta-api`, replace `sampleCustomer` and `/prototype/customer-profile` with a TanStack Query hook, Zod boundary validation, and `/customers/:customerId`, keeping `CustomerProfile`'s props intact.
- Aligning `pta-mobile/src/styles/tokens.json` with `/DESIGN.md` (fixing `ink.muted` contrast on `background` and using `brand.dark` behind white text) is tracked as a separate mobile change.
