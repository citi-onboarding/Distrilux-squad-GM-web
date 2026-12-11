## 1. SDD

- [x] 1.1 Write the proposal, the `order-product-catalog` spec, and the design
- [x] 1.2 Run `openspec validate add-product-catalog-screen --strict`

## 2. Red

- [x] 2.1 Catalog tests: open without typing, categories with counts, one category, category and search, pages and back to page 1, add with meters, add an existing product, close, empty, failure and retry
- [x] 2.2 Run the tests and confirm they fail for the expected reason

## 3. Green

- [x] 3.1 Schemas, calls, and queries of the categories and the catalog page; the catalog component; `paged` in `ProductResults`; "Ver catálogo" on the page
- [x] 3.2 Run the tests and confirm they pass

## 4. Refactor

- [x] 4.1 Tidy names and remove duplication with every test still green

## 5. Consolidation

- [ ] 5.1 Playwright + axe: the catalog open with a category and a page, at desktop width and at 390 px, by keyboard
- [ ] 5.2 Reverse proofs: break each rule once and confirm a test fails
- [ ] 5.3 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [ ] 5.4 Manual check in the browser against the local API with the real catalog, confirming the number of categories
- [ ] 5.5 Write `docs/changes/add-product-catalog-screen.md` from the template, add it to the index, and evaluate an ADR
- [ ] 5.6 Review with `citi-review-change` and write the pull request texts of both repositories
