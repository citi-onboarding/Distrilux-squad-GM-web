## 1. SDD

- [x] 1.1 Write the proposal, the `commercial-panel` spec, the `portal-navigation` and `erp-sync` deltas, and the design
- [x] 1.2 Run `openspec validate add-commercial-panel-screen --strict`

## 2. Red

- [x] 2.1 Developer writes the unit tests of the week helpers (Monday check, previous and next Monday, current week in America/Recife) and of the change in percent
- [x] 2.2 Developer writes the screen tests with MSW for every scenario of `commercial-panel`: week, change, navigation and address, breakdown tables, overdue list, filter, links, empty states, time of the data, failure and retry, outdated-data warning
- [x] 2.3 Developer updates the Sprint 3 areas tests for `/painel` and `/contratos`
- [x] 2.4 Developer writes the Playwright + axe test of both tabs at desktop width and at 390 px, and updates the Sprint 3 area e2e test
- [ ] 2.5 Run the new tests and confirm they fail for the expected reason

## 3. Green

- [x] 3.1 Implement the `commercial-panel` feature: schemas, API calls, queries, week helpers, and components
- [x] 3.2 Implement the route page and route `/painel` to it; remove Painel do comercial from the Sprint 3 areas
- [ ] 3.3 Run the new tests and confirm they pass

## 4. Refactor

- [ ] 4.1 Tidy names and remove duplication without changing behavior
- [ ] 4.2 Rerun the affected tests and confirm they stay green

## 5. Consolidation

- [ ] 5.1 Reverse proofs: break each rule once and confirm a test fails
- [ ] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [ ] 5.3 Manual check in the browser against the local API with fictional data
- [ ] 5.4 Write `docs/changes/add-commercial-panel-screen.md` from the template with the real output, add it to the index, and evaluate an ADR
- [ ] 5.5 Review with `citi-review-change` and write the pull request text, linking the `pta-api` pull request
