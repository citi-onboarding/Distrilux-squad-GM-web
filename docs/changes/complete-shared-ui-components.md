---
change_id: complete-shared-ui-components
date: 2026-12-03
status: shipped
owners: [Squad GM]
tags: [design-system, ui, accessibility, tailwind, table]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/archive/2026-12-04-complete-shared-ui-components/
---

# Complete shared UI components, semantic spacing tokens, and standardized states

## Objective

Complete the DistriLux web design system so every upcoming sprint screen (`S2-05`, `S2-07`, `S2-08`) reuses semantic prototype spacing tokens, a shared accessible `DataTable`, standardized `EmptyState` and `LoadingState` components, and consistent modal keyboard focus management without duplicating markup across features.

## Change made

- Added 12 semantic prototype spacing tokens (`--spacing-page-x-sm`, `--spacing-page-x`, `--spacing-page-y`, `--spacing-page-bottom`, `--spacing-section`, `--spacing-card`, `--spacing-card-lg`, `--spacing-field`, `--spacing-sidebar`, `--spacing-topbar`, `--spacing-content-max`, `--spacing-control`) and a reduced-motion-safe `.ds-skeleton` animation to `src/shared/styles/globals.css`, verified by `src/shared/styles/design-tokens.test.ts`.
- Implemented domain-independent shared primitives in `src/shared/ui/`:
  - `DataTable` (`data-table.tsx`): native semantic `<table>` with `sr-only` caption, uppercase `<th scope="col">` headers, `mono` and right-aligned `numeric` column tones, keyboard-operable interactive rows (`tabIndex={0}`, `Enter`/`Space`, gold left accent hover), polite `role="status"` count announcement, built-in `LoadingState`, and built-in `EmptyState`.
  - `EmptyState` (`empty-state.tsx`): `card` and `inline` variants with optional icon medallion, title, explanatory description, and action slot.
  - `LoadingState` (`loading-state.tsx`): `page`, `section` (with optional `.ds-skeleton` bars), and `inline` variants exposing `role="status"`, `aria-live="polite"`, and `aria-busy="true"`.
- Enhanced `Dialog` (`dialog.tsx`) to move keyboard focus into the modal upon opening, preserve focus inside controlled inputs when parent components re-render with inline `onClose` callbacks (`onCloseRef` with `[open]` effect dependency), trap `Tab`/`Shift+Tab` inside the modal while open, and restore focus to the triggering element upon closing.
- Refactored all existing web screens to use the standardized components: `src/app/route-guards.tsx` (`SessionLoadingView` → `LoadingState`), `src/features/customers/components/receivables-section.tsx` (`DataTable` + `EmptyState`), and `src/app/routes/design-system-showcase-page.tsx` (interactive `DataTable` / `LoadingState` / `EmptyState` showcase).
- Updated `/DESIGN.md` with the semantic spacing token table and new component specifications.

## Resulting behavior

- Every screen and table shares identical loading announcements (`role="status"`, `aria-busy="true"`), empty states in Brazilian Portuguese, and keyboard-accessible dark navy table styling.
- Interactive table rows respond to pointer click, `Enter`, and `Space`, showing the 2 px solid gold `:focus-visible` outline.
- Opening and closing a modal dialog preserves keyboard focus continuity without losing the user's position, keeps focus inside controlled fields while typing across parent re-renders, and traps `Tab`/`Shift+Tab` inside the active modal.

## Impact

- **UI & features:** Eliminates hand-rolled tables, empty paragraphs, and ad-hoc loading markup across `src/app` and `src/features/customers`, providing ready-to-use primitives for `S2-05`, `S2-07`, and `S2-08`.
- **APIs & security:** None. No external endpoint, credential, or dependency added.
- **ADR evaluation:** Not applicable — extends existing [ADR-0001](../adr/0001-design-system.md) without introducing a new architectural trade-off or dependency.

## Validations executed

- `pnpm format:check` — passed (`All matched files use Prettier code style!`).
- `pnpm verify` — passed:
  - `pnpm typecheck` (`tsc --noEmit`) — exit code `0`.
  - `pnpm lint` (`eslint .`, including architecture boundaries and kebab-case/no-barrel rules) — exit code `0`.
  - `pnpm test` (`vitest run`) — `25 passed (25)` test files, `196 passed (196)` tests (including 57 WCAG AA/token/spacing assertions and 38 `src/shared/ui` tests covering every component, controlled-input focus stability, and `Dialog` `Tab`/`Shift+Tab` trapping).
  - `pnpm spec:validate` (`openspec validate --all --strict --no-interactive`) — `4 passed, 0 failed` (including `complete-shared-ui-components`).
  - `pnpm skills:check` — passed.
- `pnpm test:coverage` — passed (`All files`: `95%` statements, `90.41%` branches, `93.47%` functions, `94.95%` lines; `shared/ui`: `97.46%` statements, `92.43%` branches, `100%` functions, `97.42%` lines).
- `pnpm build` (`pnpm typecheck && vite build`) — passed (`✓ built in 721ms`).

## Related artifacts

- Proposal: `openspec/changes/archive/2026-12-04-complete-shared-ui-components/proposal.md`
- Specification: `openspec/specs/shared-ui-states/spec.md`
- Design: `openspec/changes/archive/2026-12-04-complete-shared-ui-components/design.md`
- Tasks: `openspec/changes/archive/2026-12-04-complete-shared-ui-components/tasks.md`
- Related ADR: `docs/adr/0001-design-system.md` (ADR-0001)
- Design specification: `/DESIGN.md`

## Usage

Import shared primitives directly by concrete file path (no barrels):

- `@/shared/ui/data-table` (`DataTable`)
- `@/shared/ui/empty-state` (`EmptyState`)
- `@/shared/ui/loading-state` (`LoadingState`)

Preview them live at `http://localhost:5173/prototype/design-system` after running `pnpm dev` inside `pta-web/`.

## Implementation notes

### Review fix TDD evidence (`Dialog` controlled input focus & `Tab` trap)

- **Red (before `onCloseRef` + `Tab` trap in `src/shared/ui/dialog.tsx`):**
  - `src/shared/ui/navigation-primitives.test.tsx > keeps focus inside a controlled input in Dialog when parent re-renders with inline onClose` failed with `Expected the element to have value: abc`, `Received: a` because `[open, onClose]` re-ran the effect on every keystroke and moved focus back to the dialog container.
  - `src/shared/ui/navigation-primitives.test.tsx > traps Tab and Shift+Tab focus within Dialog` failed with `Expected element with focus: <button aria-label="Fechar janela">`, `Received element with focus: <body>` because `Tab` escaped the modal.
- **Green (after storing `onClose` in `onCloseRef` with `[open]` dependency and trapping `Tab`/`Shift+Tab` in `dialog.tsx`):**
  - `pnpm exec vitest run src/shared/ui/navigation-primitives.test.tsx` passed (`13 passed (13)`), confirming the controlled input keeps focus and reaches `"abc"` and `Tab`/`Shift+Tab` wraps cleanly between the first and last focusable elements inside `Dialog`.

### Follow-up note for S2-07 (`DataTable` clickable rows)

When the S2-07 customer list adds navigation from rows to the customer profile, prefer placing a native `<Link>` in the primary cell (customer name) so screen readers preserve full cell content and announce link semantics, treating row click only as a pointer shortcut rather than putting `tabIndex={0}` and `aria-label` on `<tr>`.
