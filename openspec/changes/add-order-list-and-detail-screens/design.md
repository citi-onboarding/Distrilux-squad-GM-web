## Context

`/pedidos` is the provisional area of `portal-navigation`. The order screen of S2-08 and S2-09 lives on `/pedidos/novo?cliente=<code>` and opens the customer's open order through `POST /api/v1/orders`. `pta-api` S2-11 adds `GET /api/v1/orders` (filters `q`, `status`, `vendedor`, `page`; 20 per page; the portfolio decided on the server) and `GET /api/v1/orders/{id}/history`, and lets `FINANCEIRO` read `GET /api/v1/orders/{id}`. The customer search (S2-07) already keeps its search and page in the address.

## Goals / Non-Goals

**Goals:** the order list with its filters, the order detail with its history, and the two actions of the S2-11 card.

**Non-Goals:** the Sprint 3 statuses and forwarding to finance, polling, and any API change.

## Decisions

### 1. Two routes, one feature

`/pedidos` and `/pedidos/:id` live in `features/orders` with the builder: new schemas (`orderListSchema`, `orderHistorySchema`, both strict), API functions (`fetchOrders`, `fetchOrder`, `fetchOrderHistory`), and queries keyed by the filters and by the id. `/pedidos/:id` allows `VENDEDOR`, `GERENTE`, and `FINANCEIRO`; `/pedidos/novo` stays a static route and wins over `:id`. An id that is not a positive whole number shows "Pedido não encontrado." without asking the API.

### 2. Filters in the address

Like the customer search: `busca`, `status`, `vendedor`, and `pagina` are read from and written to the address, so a reload and **Voltar** keep them. Changing a filter returns to page 1. The customer text waits for a short pause before asking the API. The row link carries the list's address, and **Voltar** returns to it (or to `/pedidos` when the detail was opened directly).

### 3. Seller options from the orders shown

`pta-api` has no route listing sellers. The options of "Vendedor" are the distinct `sellerName` of the orders on the current page, sorted, plus the selected seller while selected. Trade-off: a seller with no order on the page is not offered until the filter is cleared; accepted by the owner for this sprint, without an API change. Alternative rejected: a new sellers route in `pta-api` (another pull request).

### 4. A detail page of its own

The builder's read-only `OrderView` belongs to the customer's open order (back to the customer, **Ajustar pedido**, **Novo pedido**). The detail is a new page that reuses `OrderItemsList`, `Badge`, `Banner`, and the shared `Timeline`, and shows the actions of the card only: **Continuar montando** (a link to the builder, which opens the draft) and **Tentar de novo**.

### 5. Trying again from the detail

**Tentar de novo** is a mutation on `submit` with the shown `totalCents`, like the builder. Its answer replaces the cached order under its id and under the customer's builder key, and refreshes the history and the list; a refusal shows its Portuguese detail, and a `409`, a `5xx`, or a failure reads the order again, since its status may have changed.

### 6. History newest first

The API answers oldest first; the page reverses it, as in the prototype. The label of each status is one map shared by the list, the detail, and the history.

### 7. Roles on the screen are presentation only

The screen hides the Vendedor column and filter from a seller and the actions from finance, but the portfolio and the permissions are enforced by `pta-api`; a refusal is shown as such.

### 8. One order, several cached copies

The same order is cached under the customer's builder key, under its id, in its history, and in list pages. Every action that changes it (sending and reopening in the builder, **Tentar de novo** in the detail) updates the copy it answers and marks the others to be read again, so the list's 30-second freshness never hides a change made in the same tab. Found in the branch review.

## Risks / Trade-offs

- **Release order:** depends on `pta-web` #7 (S2-09) and on the `pta-api` S2-11 routes; reaching `main` before them shows "Não foi possível carregar os pedidos.".
- **Seller options:** incomplete with many pages (decision 3).
- **Stale list:** the list does not poll; an order changed in another tab shows its new status once the list is read again (after 30 seconds, or on a reload).
