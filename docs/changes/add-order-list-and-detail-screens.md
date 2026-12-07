---
change_id: add-order-list-and-detail-screens
date: 2026-12-07
status: in-progress
owners: [João Godoy]
tags: [web, orders, history, accessibility]
related_adrs: []
openspec_change: openspec/changes/add-order-list-and-detail-screens/
---

# Order list and order detail with its status history (S2-11, web)

## Objective

Close the order from end to end on the screen (F08, US-009): after sending, the seller finds every order of their portfolio with its ERP number and everything that happened to it; managers and finance follow every seller. It reads the `pta-api` S2-11 routes (`add-order-list-and-history`).

## Change made

- **Reading** (`features/orders/api`): strict `orderListSchema` and `orderHistorySchema`; `fetchOrders` (filters `busca`, `status`, `vendedor`, `pagina` sent as `q`, `status`, `vendedor`, `page`, empty filters left out), `fetchOrder`, and `fetchOrderHistory`; the queries `useOrdersQuery`, `useOrderQuery`, and `useOrderHistoryQuery` (no automatic retry); `useTryOrderAgain` on `POST /api/v1/orders/{id}/submit`.
- **Pedidos** (`app/routes/order-list-page.tsx`, `components/order-list-table.tsx`): replaces the provisional area on `/pedidos`. Filters and page live in the address; the customer filter asks after a 300 ms pause; a status that does not exist in the address is ignored; a changed filter returns to page 1. "Vendedor" options are the sellers of the orders shown plus the selected one (design decision 3).
- **Order detail** (`app/routes/order-detail-page.tsx`): new route `/pedidos/:id` for `VENDEDOR`, `GERENTE`, and `FINANCEIRO`. `readOrderId` refuses an id that is not a whole number from 1 to the `serial` limit without asking the API. The history reuses the shared `Timeline`, reversed to show the newest first. The list link and row carry the filtered address, which **Voltar** uses only when it starts with `/pedidos`.
- **Actions** (`OrderActions`): **Continuar montando** links a draft to the builder (`/pedidos/novo?cliente=<code>`); **Tentar de novo** resends with the shown total, then replaces the cached order (by id and in the customer's builder) and reads the history and the list again; a `409` or a failure reads the order again. Sellers and managers only.
- **Cached copies** (`markOrderCopiesStale`): sending and reopening in the builder, and **Tentar de novo** in the detail, mark the order by id, its history, and the list pages to be read again, so the list's 30-second freshness never hides a change made in the same tab (design decision 8).
- **Shared pieces:** `ORDER_STATUS_LABELS` (one label and tone per status for the list, filter, detail, and history), `formatOrderDate` and `formatHistoryTime` (Recife time), `orderPath` and `ORDER_LIST_PATH`, `SEND_FAILED` (now also used by the builder), the `Pagination` component (now also used by the customer search), and a `label` prop on `Timeline`.
- **Tests:** `order-tracking-api.test.ts`, `order-list.test.tsx`, `order-detail.test.tsx`, `order-tracking-caches.test.tsx` (with the S2-11 read routes added to the fake orders API), `e2e/order-tracking.spec.ts`, and the `/pedidos` case of `sprint-3-areas.test.tsx`.

## Resulting behavior

- A seller opens **Meus pedidos** with "Os pedidos que você criou, do mais recente para o mais antigo." and the columns Pedido, Cliente, Data, Status, Nº ERP, and Total; managers and finance open **Pedidos** with the Vendedor column. Each row (click or Enter) and its `#id` open the detail.
- "Filtrar por cliente", "Status", and, for managers and finance, "Vendedor" combine and stay in the address; 20 orders per page with **Anterior** and **Próxima**; "Nenhum pedido com esses filtros." when nothing matches; "Não foi possível carregar os pedidos." with **Tentar novamente** on a failure.
- `/pedidos/:id` shows **Voltar**, "Pedido #id" with the status badge and the customer, "Nº no ERP" once the order has one, the API's message, the items, the total, and "Histórico de status" newest first ("Enviado ao ERP (antes: Enviando)", "07/12/2026 às 10:05 · Patrícia Lins", and the message).
- Another portfolio shows "Este pedido é de outra carteira."; an unknown or invalid id "Pedido não encontrado."; another failure "Não foi possível abrir o pedido." with **Tentar novamente**; a failed history "Não foi possível carregar o histórico." with the order still shown.
- A draft shows "Rascunho salvo. Continue de onde parou." with **Continuar montando**; a sending error shows **Tentar de novo**; finance sees neither.
- An order sent from the builder shows "Enviado ao ERP" the next time the list opens in the same tab; after **Tentar de novo**, the customer's builder no longer shows the old "Erro de envio".

## Impact

- **Routes and navigation:** `/pedidos` leaves the provisional state; new `/pedidos/:id`; `/pedidos/novo` keeps the builder.
- **API contract:** reads `GET /api/v1/orders`, `GET /api/v1/orders/{id}`, and `GET /api/v1/orders/{id}/history` (`pta-api` S2-11, `pta-api` #11), and reuses `submit`. No API change.
- **Components:** `Pagination` replaces the customer search's own pagination; `Timeline` gains `label`; the builder imports `SEND_FAILED`, and its sending and reopening now also mark the order's other cached copies to be read again. The customer search and builder tests pass unchanged.
- **Security:** the portfolio and the permissions stay on the server; hiding the Vendedor column and the actions is presentation only.
- **Release order:** this branch is cut from `feat/s2-09-order-submission-web` (`pta-web` #7) and needs the `pta-api` S2-11 routes; before them the list shows "Não foi possível carregar os pedidos.". It reaches `main` after both.

## Validations executed

Run on `feat/s2-11-orders-list-web` on 2026-12-07 (Node 22.23.5):

- OpenSpec: `pnpm exec openspec validate add-order-list-and-detail-screens --strict` → `Change 'add-order-list-and-detail-screens' is valid`.
- Cycle 1 (reading the routes). Red: `order-tracking-api.test.ts` → `Tests 7 failed (7)` (`fetchOrders`, `fetchOrder`, `fetchOrderHistory` not functions). Green: `Tests 7 passed (7)`; `pnpm verify` → `Tests 462 passed (462)`. Refactor (`orderIdSchema`, `orderCustomerSchema`): same.
- Cycle 2 (the list). Red: `order-list.test.tsx` and `sprint-3-areas.test.tsx` → `Tests 20 failed | 10 passed (30)` (no "Pedidos" table, no empty or failure text, "Área provisória" still shown). Green: `Tests 30 passed (30)`; `pnpm verify` → `Tests 480 passed (480)`. Refactor (`Pagination`, `orderPath`): same.
- Cycle 3 (detail and history). Red: `order-detail.test.tsx` → `Tests 11 failed (11)` (no `/pedidos/:id`). Green: `Tests 29 passed (29)` with the list; `pnpm verify` → `Tests 491 passed (491)`. Refactor (`SummaryFigures` for the total, `ORDER_LIST_PATH`): same.
- Cycle 4 (actions). Red: `Tests 6 failed | 14 passed (20)` (no **Continuar montando**, no **Tentar de novo**; the three finance and sent-order tests passed and guard the fix) and `pnpm exec playwright test e2e/order-tracking.spec.ts` → 2 detail tests failed, 2 list tests passed. Green: `Tests 20 passed (20)`; `pnpm verify` → `Tests 500 passed (500)`; Playwright `4 passed`. Refactor (`SEND_FAILED` shared): same.
- Branch review (impartial agent, 2026-12-07): contract, boundaries, accessibility, and query keys without problems. Found: the list kept showing an order sent from the builder for up to 30 seconds in the same tab; **Tentar de novo** left the builder's cached copy as "Erro de envio" (sending again from it answered `409`); opening a row (click or keyboard) had no test; a scenario title of `portal-navigation` contradicts its text (kept, see notes).
- Cycle 5 (review fixes). Spec and design first (the list after a change in the same tab, the builder after **Tentar de novo**, opening a row with the keyboard; design decision 8). Red: `pnpm exec vitest run` → `Tests 2 failed | 501 passed (503)` (the list not read again; "Erro de envio" still in the builder); the keyboard row test passed and guards it. Green: `Tests 2 passed (2)`; `pnpm verify` → `Tests 503 passed (503)`; `pnpm test:e2e` → `27 passed`. Refactor (`markOrderCopiesStale` shared by the builder and **Tentar de novo**): same.
- Reverse proofs (22, one at a time, on the four test files, `48` tests): finance sees the actions; a seller gets the Vendedor filter; a seller sees the Vendedor column; history oldest first; **Voltar** ignores the list; status filter not sent; empty filters sent; a filter change keeps the page; the chosen seller dropped from the options; an unknown status from the address accepted; **Tentar de novo** sends another total; no history refresh after it; no new reading after a conflict; its refusal hidden; an invalid id asked to the API; `403` shown as a failure; the history failure hidden; a wrong status label; the builder not marking the other copies; **Tentar de novo** leaving the builder's copy; a row opened without the list address; **Continuar montando** to another customer. All 22 caught (from `1 failed | 47 passed (48)` to `4 failed | 44 passed (48)`). The "builder's copy" proof first broke the draft-change mutation by mistake and passed; aimed at **Tentar de novo**, it failed as it should.
- `pnpm format:check` → `All matched files use Prettier code style!`
- `pnpm verify` → `Test Files 49 passed (49)`, `Tests 503 passed (503)`, OpenSpec `Totals: 12 passed, 0 failed (12 items)`.
- `pnpm build` → exit code 0.
- `pnpm test:coverage` → all files 96.95% statements, 90.5% branches, 97.37% functions, 97.25% lines.
- `pnpm test:e2e` → `27 passed`.
- Manual verification against a running `pta-api`: not run; the screens are covered against the API contract with MSW and Playwright route mocks.

## Related artifacts

- Proposal: [`openspec/changes/add-order-list-and-detail-screens/proposal.md`](../../openspec/changes/add-order-list-and-detail-screens/proposal.md)
- Specifications: [`order-tracking`](../../openspec/changes/add-order-list-and-detail-screens/specs/order-tracking/spec.md) and [`portal-navigation`](../../openspec/changes/add-order-list-and-detail-screens/specs/portal-navigation/spec.md) deltas
- Design: [`design.md`](../../openspec/changes/add-order-list-and-detail-screens/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/add-order-list-and-detail-screens/tasks.md)
- ADR: Not applicable. The change adds two screens inside the existing `features/orders` boundary, reuses the design system (ADR-0001) and the server-side portfolio rule, and adds no dependency, architecture boundary, or cross-project contract. The seller options from the orders shown are a local, reversible choice recorded in design decision 3.

## Usage

- `/pedidos?busca=juazeiro&status=ERRO_ENVIO&vendedor=Patr%C3%ADcia%20Lins&pagina=2`
- `/pedidos/1033`

## Implementation notes

- The "Vendedor" options are incomplete when the orders span many pages: a seller with no order on the current page is not offered until the filter is cleared. A sellers route in `pta-api` would remove this.
- The detail header shows the customer but not the seller: `OrderResponse` has no seller.
- The items table keeps the builder's column title "Preço de tabela"; for an order sent after `pta-api` S2-11 the price shown is the one kept at sending.
- The list and the detail do not poll; a change made in another tab shows once the list is read again (after 30 seconds, or on a reload).
- The scenario title "Areas of this sprint keep the provisional state" in `portal-navigation` keeps its old name because the validator refuses to drop a scenario of a modified requirement; its text now says Pedidos shows the list.
