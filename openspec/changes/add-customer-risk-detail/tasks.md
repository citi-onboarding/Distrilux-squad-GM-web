## 1. SDD

- [x] 1.1 Write the proposal, the `customer-risk` delta, and the design
- [x] 1.2 Run `openspec validate add-customer-risk-detail --strict`

## 2. Red

- [x] 2.1 Labels of the numbers (score, days, interval, drop)
- [x] 2.2 List: row click and Enter open the profile, "Ver cliente" by click and keyboard, "Registrar ligação" by click and Enter stays on the list
- [x] 2.3 Profile: the numbers, single purchase and no drop, API without the numbers, seller, manager, and finance
- [x] 2.4 Run the tests and confirm they fail for the expected reason

## 3. Green

- [x] 3.1 Optional `factors` in the schema, the labels, the card's numbers, the row and "Ver cliente"
- [x] 3.2 Run the tests and confirm they pass

## 4. Refactor

- [x] 4.1 Tidy names and remove duplication with every test still green

## 5. Consolidation

- [x] 5.1 Playwright + axe: `/risco` and a profile with the numbers at desktop width and at 390 px
- [x] 5.2 Reverse proofs: break each rule once and confirm a test fails
- [x] 5.3 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.4 Manual check in the browser against the local API with seller, manager, and finance
- [x] 5.5 Write `docs/changes/add-customer-risk-detail.md` from the template, add it to the index, and evaluate an ADR
- [ ] 5.6 Review with `citi-review-change` and write the pull request texts of both repositories
