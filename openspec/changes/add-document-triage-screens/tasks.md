## 1. SDD

- [x] 1.1 Write the proposal, the `document-triage` spec, the `portal-navigation` delta, and the design
- [x] 1.2 Run `openspec validate add-document-triage-screens --strict`

## 2. Cycle 1: binary client, upload, result, and illegible file

- [x] 2.1 Red: client tests (binary body, `requestBlob`), feature unit tests (labels), and screen tests with MSW for the upload (checks, waiting, refusals), the result (kind, reason, status, alerts, customer found, steps, PDF), and the illegible file
- [x] 2.2 Green: shared client, feature schemas and calls, upload and result components, `/importar` and `/importar/:id`
- [x] 2.3 Refactor with every test still green

## 3. Cycle 2: order to draft

- [x] 3.1 Red: customer choice and search, line review, product choice and removal, "Criar rascunho" rules, success, open draft dialog (add, replace, see), other `409`, `403`, `422`
- [x] 3.2 Green: review state, slots filled in `src/app`, draft mutation, dialog
- [x] 3.3 Refactor with every test still green

## 4. Cycle 3: recent triages and navigation

- [x] 4.1 Red: list (columns, manager column, link, empty, failure), Sprint 3 areas and router tests
- [x] 4.2 Green: list component and query; Triagem de documentos leaves the Sprint 3 areas
- [x] 4.3 Refactor with every test still green

## 5. Cycle 4: contract and other documents

- [x] 5.1 Red: contract proposal, manager link, seller forward; other document summary, destination, forward, failure
- [x] 5.2 Green: forward mutation and the two action blocks
- [x] 5.3 Refactor with every test still green

## 6. Consolidation

- [x] 6.1 Playwright + axe test of `/importar` and `/importar/{id}` at desktop width and at 390 px
- [x] 6.2 Reverse proofs: break each rule once and confirm a test fails
- [x] 6.3 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 6.4 Manual check in the browser against the local API with fictional PDFs
- [x] 6.5 Write `docs/changes/add-document-triage-screens.md` from the template, add it to the index, and evaluate an ADR
- [x] 6.6 Review with `citi-review-change` and write the pull request text, linking the `pta-api` pull request #19
