## 1. SDD

- [x] 1.1 Write the proposal, the `document-triage` delta, and the design
- [x] 1.2 Run `openspec validate add-document-discard-screen --strict`

## 2. Red

- [x] 2.1 Developer writes the unit tests of the discarded label and the screen tests with MSW: button visibility by status, confirmation, cancel, discard sent once, list read again, `409` sentence, failure, discarded state (with and without a name), discarded order without actions
- [x] 2.2 Developer adds the Playwright + axe test: the confirmation and a discarded triage at 390 px
- [x] 2.3 Run the new tests and confirm they fail for the expected reason

## 3. Green

- [x] 3.1 Accept the status `discarded` in the schema; add the discard call and mutation
- [x] 3.2 Add the button, the confirmation, and the discarded state; hide the actions of a discarded document
- [x] 3.3 Run the new tests and confirm they pass

## 4. Refactor

- [x] 4.1 Tidy names and remove duplication without changing behavior
- [x] 4.2 Rerun the affected tests and confirm they stay green

## 5. Consolidation

- [ ] 5.1 Reverse proofs: break each rule once and confirm a test fails
- [ ] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [ ] 5.3 Check in the browser with the API change on the local Docker database (sender, manager, finance)
- [ ] 5.4 Write `docs/changes/add-document-discard-screen.md` from the template with the real output, and add it to the index
- [ ] 5.5 Review with `citi-review-change` and write the pull request text, linking the `pta-api` pull request
