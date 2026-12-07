## 1. SDD

- [x] 1.1 Write the proposal, the `orders` spec delta, and the design
- [x] 1.2 Run `openspec validate add-order-submission-screen --strict`

## 2. Cycle 1: order response in every status

- [x] 2.1 Red: schema and API tests for the five statuses, `erpNumber`, `message`, `creditCheck`, and an unknown status; the draft screen opened with the current API response
- [x] 2.2 Green: `orderSchema` and the fixtures
- [x] 2.3 Refactor and rerun

## 3. Cycle 2: sending

- [x] 3.1 Red: `submitOrder` and `reopenOrder` API tests; screen tests for sending (sent, waiting, empty, above the synchronized credit, customer who may not order, prices changed, `422`, `409`, failure)
- [x] 3.2 Green: API functions, mutation, **Enviar ao ERP**, and the outcome message
- [x] 3.3 Refactor and rerun

## 4. Cycle 3: statuses after the sending

- [x] 4.1 Red: screen tests for blocked (figures, **Ajustar pedido**), sent (ERP number, links), sending error (**Tentar de novo**), and sending (**Atualizar**); Playwright with axe for the blocked and sent views at desktop and `390 px`
- [x] 4.2 Green: the read-only order view and its actions
- [x] 4.3 Refactor and rerun

## 5. Cycle 4: review fixes

- [x] 5.1 Red: **Novo pedido** after a sent order opens a new draft; focus on the heading after a status change; the refusal of a sending disappears after a saved change; a quantity typed right before sending is saved first; **Atualizar**, `409`, and a failure show the order read again; `403` refusal
- [x] 5.2 Green: the fixes
- [x] 5.3 Refactor and rerun

## 6. Consolidation

- [x] 6.1 Reverse proofs: break each rule on purpose and confirm a test fails
- [x] 6.2 Run `pnpm format:check`, `pnpm verify`, `pnpm build`, `pnpm test:coverage`, and `pnpm test:e2e`
- [x] 6.3 Write `docs/changes/add-order-submission-screen.md`, decide on an ADR, and update the index
- [x] 6.4 Review the branch and prepare the pull request text
