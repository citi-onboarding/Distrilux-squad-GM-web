## 1. SDD

- [x] 1.1 Write the proposal, the `historical-load-report` spec, the `commercial-panel` and `portal-navigation` deltas, and the design
- [x] 1.2 Run `openspec validate add-monthly-invoicing-and-load-report-screens --strict`

## 2. Cycle 1: Evolução mensal

- [x] 2.1 Red: month labels; the tab (address, chart, legend, partial, table, both sources, failure and retry, only the monthly request)
- [x] 2.2 Green: schema, call, query, labels, chart, and table in `commercial-panel`; the third tab of `/painel`
- [x] 2.3 Refactor with every test still green

## 3. Cycle 2: Carga do histórico

- [x] 3.1 Red: rule labels; the report (time, counts, problems, unknown rule, pending row opened, empty file, failed load, never ran, failure and retry); Sprint 3 areas and router tests
- [x] 3.2 Green: `historical-load` feature and `/carga`; Carga do histórico leaves the Sprint 3 areas
- [x] 3.3 Refactor with every test still green

## 4. Consolidation

- [x] 4.1 Playwright + axe test of the monthly tab and `/carga` at desktop width and at 390 px
- [x] 4.2 Reverse proofs: break each rule once and confirm a test fails
- [x] 4.3 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 4.4 Manual check in the browser against the local API with the real load (the response times were not measured)
- [x] 4.5 Write `docs/changes/add-monthly-invoicing-and-load-report-screens.md` from the template, add it to the index, and evaluate an ADR
- [ ] 4.6 Review with `citi-review-change` and write the pull request texts of both repositories
