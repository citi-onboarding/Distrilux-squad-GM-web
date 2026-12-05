## 1. SDD

- [x] 1.1 Write the proposal, the `orders` spec, and the design
- [x] 1.2 Run `openspec validate add-draft-order-screen --strict`

## 2. Red

- [x] 2.1 Developer writes unit tests for the order schemas and API functions (paths, bodies with quantity or meters, integer cents)
- [x] 2.2 Developer writes screen tests: opening (new, resumed, no customer, 403, 404, 409, failure with retry, finance denied), search (pause, 2 characters, results, nothing found, more than 20, failure), adding (quantity, meters with the notice, invalid quantity, refusal, 50 items, no meters choice for unit products), items (listed, change, invalid, remove, inactive), summary (within and above the credit, recalculated), saving (time updated, leave and come back)
- [x] 2.3 Developer adds a Playwright test with axe for the order screen at desktop and `390 px`, and updates the profile test where Novo pedido now opens a real screen
- [x] 2.4 Run the new tests and confirm they fail for the expected reason

## 3. Green

- [x] 3.1 Move `formatBrl` to `src/shared/lib/format-money.ts` and use it from `customers`
- [x] 3.2 Implement `features/orders` (schemas, API functions, queries and mutations, components)
- [x] 3.3 Add the `/pedidos/novo` route for `VENDEDOR` and `GERENTE`
- [x] 3.4 Run the new tests and confirm they pass

## 4. Refactor

- [x] 4.1 Tidy names and remove duplication without changing behavior
- [x] 4.2 Rerun the affected tests and confirm they stay green

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Manual verification against the local `pta-api` from `feat/s2-08-draft-order-api`
- [x] 5.3 Write `docs/changes/add-draft-order-screen.md` from the template with the real validation output, and add it to the index

## 6. Rolls and meters easier to tell apart (manual verification feedback)

- [x] 6.1 Specify the unit inside the quantity field, the highlighted meters field, the meters of one roll when choosing meters, the conversion preview, the notice in the warning tone, and the unit in the items table
- [x] 6.2 Developer writes the tests and confirms they fail
- [x] 6.3 Implement them and confirm the tests pass
- [x] 6.4 Rerun the gates and record the change in the change summary

## 7. Review fixes (impartial review before the PR)

- [x] 7.1 Specify the focus kept while saving and after a quantity is saved, nothing sent twice, the quantity put back when saving fails, and leaving only after the change being saved is saved
- [x] 7.2 Developer writes the tests and confirms they fail
- [ ] 7.3 Implement them and confirm the tests pass
- [ ] 7.4 Rerun the gates and record the fixes in the change summary
