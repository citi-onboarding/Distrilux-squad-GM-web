## 1. SDD

- [x] 1.1 Create proposal, `shared-ui-states` delta spec, design, and tasks under `openspec/changes/complete-shared-ui-components/`
- [x] 1.2 Update `/DESIGN.md` with semantic spacing tokens, `DataTable`, `EmptyState`, and `LoadingState`
- [ ] 1.3 Run `pnpm spec:validate`

## 2. Red

- [ ] 2.1 Developer updates `src/shared/styles/design-tokens.test.ts` to assert all semantic prototype spacing tokens and reduced-motion skeleton rules
- [ ] 2.2 Developer writes rendering and behavior tests for `DataTable` (`src/shared/ui/data-table.test.tsx`), `EmptyState` (`src/shared/ui/empty-state.test.tsx`), `LoadingState` (`src/shared/ui/loading-state.test.tsx`), and `Dialog` focus restoration
- [ ] 2.3 Run the new tests and confirm they fail before implementation

## 3. Green

- [ ] 3.1 Add semantic spacing tokens and `.ds-skeleton` animation (with `prefers-reduced-motion` guard) to `src/shared/styles/globals.css`
- [ ] 3.2 Implement `DataTable`, `EmptyState`, `LoadingState`, and `Dialog` focus management in `src/shared/ui/`
- [ ] 3.3 Adopt `LoadingState`, `EmptyState`, and `DataTable` in `src/app/route-guards.tsx`, `src/features/customers/components/receivables-section.tsx`, and `src/app/routes/design-system-showcase-page.tsx`
- [ ] 3.4 Run all unit tests and confirm they pass

## 4. Refactor

- [ ] 4.1 Verify zero duplication across table, empty, and loading markup and clean Tailwind class ordering with Prettier
- [ ] 4.2 Re-run tests to confirm everything remains green

## 5. Consolidation

- [ ] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, and `pnpm build`
- [ ] 5.2 Create `docs/changes/complete-shared-ui-components.md` and index it in `docs/changes/README.md`
- [ ] 5.3 Run `pnpm spec:validate`
