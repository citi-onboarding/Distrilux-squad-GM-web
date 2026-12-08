## 1. SDD

- [x] 1.1 Write the proposal, the `order-tracking` and `portal-navigation` spec deltas, and the design
- [x] 1.2 Run `openspec validate add-order-list-and-detail-screens --strict`

## 2. Cycle 1: reading the order tracking routes

- [x] 2.1 Red: API tests for `fetchOrders` (query parameters, strict schema), `fetchOrder`, and `fetchOrderHistory`, including a broken contract
- [x] 2.2 Green: schemas, API functions, and query keys
- [x] 2.3 Refactor and rerun

## 3. Cycle 2: the order list

- [x] 3.1 Red: screen tests for the seller and manager headings and columns, row opening, pages, empty list, failure, filters in the address, seller options, and the provisional area gone
- [x] 3.2 Green: the Pedidos page and its route
- [x] 3.3 Refactor and rerun

## 4. Cycle 3: the order detail and history

- [x] 4.1 Red: screen tests for the detail (sent order, ERP number, message, items, total, `403`, `404`, invalid id, failure), the history (order, labels, creation, failure), and **Voltar** with the filters
- [x] 4.2 Green: the detail page, its route, and the history
- [x] 4.3 Refactor and rerun

## 5. Cycle 4: actions

- [x] 5.1 Red: **Continuar montando** on a draft, **Tentar de novo** (sent, refusal, `409`, failure), and no action for finance; Playwright with axe for both screens at desktop and `390 px`
- [x] 5.2 Green: the actions
- [x] 5.3 Refactor and rerun

## 6. Cycle 5: review fixes

- [x] 6.1 Spec and design first: the list after a change in the same tab, the builder after **Tentar de novo**, and opening a row with the keyboard
- [x] 6.2 Red: the list read again after sending from the builder; the builder after **Tentar de novo**; a row opened with Enter and **Voltar** from it
- [x] 6.3 Green: every order action refreshes the other cached copies
- [x] 6.4 Refactor and rerun

## 7. Consolidation

- [x] 7.1 Reverse proofs: break each rule on purpose and confirm a test fails
- [x] 7.2 Run `pnpm format:check`, `pnpm verify`, `pnpm build`, `pnpm test:coverage`, and `pnpm test:e2e`
- [x] 7.3 Write `docs/changes/add-order-list-and-detail-screens.md`, decide on an ADR, and update the index
- [x] 7.4 Review the branch and prepare the pull request text
