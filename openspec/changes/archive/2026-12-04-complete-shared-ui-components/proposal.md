## Why

While the dark navy and electric gold tokens and initial primitives landed on `develop`, three shared building blocks required by upcoming sprint screens (`S2-05`, `S2-07`, `S2-08`) are still missing or hand-rolled per screen: explicit prototype spacing tokens in Tailwind 4, a reusable shared `DataTable` component, and standardized `EmptyState` and `LoadingState` components used consistently by every screen. Completing these shared primitives prevents each feature card from duplicating table markup, empty states, or loading indicators.

## What Changes

- Add semantic prototype spacing tokens (`--spacing-page-x`, `--spacing-page-x-sm`, `--spacing-page-y`, `--spacing-page-bottom`, `--spacing-section`, `--spacing-card`, `--spacing-card-lg`, `--spacing-field`, `--spacing-sidebar`, `--spacing-topbar`, `--spacing-content-max`, `--spacing-control`) to `pta-web/src/shared/styles/globals.css` and verify them in `design-tokens.test.ts`.
- Add shared accessible `DataTable`, `EmptyState`, and `LoadingState` primitives under `pta-web/src/shared/ui/` with rendering and keyboard/a11y unit tests.
- Enhance `Dialog` keyboard focus management (focus moves into the dialog on open and restores to the invoking trigger on close).
- Refactor existing portal screens (`route-guards.tsx` session loader, `ReceivablesSection` table and empty state, and `DesignSystemShowcasePage`) to consume `DataTable`, `EmptyState`, and `LoadingState` so every screen shares the same standardized states.
- Update `/DESIGN.md` to document the explicit spacing tokens and the new shared components.

In scope: `pta-web` spacing tokens, `DataTable`, `EmptyState`, `LoadingState`, `Dialog` focus restoration, adopting those primitives in existing web screens, unit/rendering tests for all shared components, and `/DESIGN.md` + change documentation.

Out of scope: backend API endpoints, new domain screens (`S2-05`, `S2-07`, `S2-08`), and altering existing authentication/authorization policies.

## Capabilities

### New Capabilities

- `shared-ui-states`: standardized table presentation, empty states, loading states, semantic spacing tokens, and keyboard focus management shared across all portal screens.

### Modified Capabilities

None.

## Impact

- **Business:** Upcoming feature cards (`S2-05`, `S2-07`, `S2-08`) can build customer lists, order tables, and receivables tables directly from tested shared components with uniform loading and empty UX in Brazilian Portuguese.
- **Security and privacy:** No API endpoint, credential, or personal data is touched.
- **API contract:** None.
- **Code:** `/DESIGN.md`, `pta-web/src/shared/styles/globals.css`, `pta-web/src/shared/styles/design-tokens.test.ts`, new `pta-web/src/shared/ui/{data-table,empty-state,loading-state}.tsx` and their tests, `pta-web/src/shared/ui/dialog.tsx`, `pta-web/src/app/route-guards.tsx`, `pta-web/src/features/customers/components/receivables-section.tsx`, and `pta-web/src/app/routes/design-system-showcase-page.tsx`.
- **Dependencies:** None.
- **Documentation:** Updated `/DESIGN.md` and new change summary `pta-web/docs/changes/complete-shared-ui-components.md`.
