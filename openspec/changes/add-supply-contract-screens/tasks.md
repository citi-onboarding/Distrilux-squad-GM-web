## 1. SDD

- [x] 1.1 Write the proposal, the `supply-contracts` spec, the `portal-navigation` delta, and the design
- [x] 1.2 Run `openspec validate add-supply-contract-screens --strict`

## 2. Cycle 1: Contratos e avisos

- [x] 2.1 Red: list (alerts, table, order, handled, empty, loading, failure), mark as handled (success, failure), Sprint 3 areas and router tests
- [x] 2.2 Green: feature schemas, calls, queries, and components; `/contratos`; Contratos e avisos leaves the Sprint 3 areas
- [x] 2.3 Refactor with every test still green

## 3. Cycle 2: check of the proposed registration

- [x] 3.1 Red: proposal with excerpts, amendment, deadline, customer (matched, search, none), checks and hints, save, refusals, discard, already registered, not a contract, not found, manager only
- [x] 3.2 Green: form state, slot filled in `src/app`, register mutation, `/contratos/conferir/:documentId`
- [x] 3.3 Refactor with every test still green

## 4. Consolidation

- [x] 4.1 Playwright + axe test of `/contratos` and `/contratos/conferir/{id}` at desktop width and at 390 px
- [x] 4.2 Reverse proofs: break each rule once and confirm a test fails
- [x] 4.3 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 4.4 Manual check in the browser against the local API with a fictional contract PDF
- [x] 4.5 Write `docs/changes/add-supply-contract-screens.md` from the template, add it to the index, and evaluate an ADR
- [x] 4.6 Review with `citi-review-change` and update the pull request text
