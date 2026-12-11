## 1. SDD

- [x] 1.1 Write the proposal, the `customer-risk` spec, the `portal-navigation` delta, and the design
- [x] 1.2 Run `openspec validate add-customer-risk-screens --strict`

## 2. Red

- [x] 2.1 Developer writes the unit tests of the validation sentence and the call labels
- [x] 2.2 Developer writes the screen tests with MSW for every scenario of `customer-risk`: list, columns, filters and address, empty and failure states, calculation and validation, the dialog, the profile cards, and the roles
- [x] 2.3 Developer updates the Sprint 3 areas, router, and customer profile tests
- [x] 2.4 Developer writes the Playwright + axe test of `/risco`, the dialog, and the profile at desktop width and at 390 px
- [ ] 2.5 Run the new tests and confirm they fail for the expected reason

## 3. Green

- [x] 3.1 Implement the `customer-risk` feature: schemas, API calls, queries and mutation, labels, and components
- [x] 3.2 Implement the `/risco` page, the `followUp` slot of the profile, and the profile page composition; remove Clientes em risco from the Sprint 3 areas
- [ ] 3.3 Run the new tests and confirm they pass

## 4. Refactor

- [ ] 4.1 Tidy names and remove duplication without changing behavior
- [ ] 4.2 Rerun the affected tests and confirm they stay green

## 5. Consolidation

- [ ] 5.1 Reverse proofs: break each rule once and confirm a test fails
- [ ] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [ ] 5.3 Manual check in the browser against the local API with fictional data
- [ ] 5.4 Write `docs/changes/add-customer-risk-screens.md` from the template, add it to the index, and evaluate an ADR
- [ ] 5.5 Review with `citi-review-change` and write the pull request text, linking the `pta-api` pull request
