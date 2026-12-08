## Why

After S2-09 the seller sends an order but cannot find it again: `/pedidos` is still the provisional area, and an order is only reachable through its customer's open order. `pta-api` S2-11 (`add-order-list-and-history`) now answers the order list with filters, the status history of an order, and lets finance read orders (F08, US-009). This change closes the order from end to end on the screen: after sending, the seller sees the ERP number and everything that happened; managers and finance follow every seller.

## What Changes

- **Pedidos (`/pedidos`)** replaces the provisional area:
  - "Meus pedidos" for a seller, "Pedidos" for managers and finance, newest first;
  - filters "Filtrar por cliente" and "Status"; managers and finance also have "Vendedor", whose options are the sellers of the orders shown;
  - columns Pedido, Cliente, Vendedor (managers and finance only), Data, Status, Nº ERP, and Total; each row opens the detail;
  - filters and page kept in the address; 20 orders per page with **Anterior** and **Próxima**.
- **Order detail (`/pedidos/:id`)**:
  - **Voltar**, "Pedido #id" with the status badge, and "Nº no ERP" when the order has one;
  - the items, the total, and "Histórico de status", newest first: the status, "(antes: …)", the date and time, the user, and the message;
  - **Continuar montando** on a draft and **Tentar de novo** on a sending error, for sellers and managers only; finance only reads.
- Another portfolio and an unknown order are explained in Portuguese.

In scope: the two screens, the `features/orders` API reading, and tests.

Out of scope / non-goals:

- The statuses "Aguardando financeiro", "Aprovado", and "Recusado", forwarding to finance, and the finance queue (Sprint 3).
- Historical ERP orders from the spreadsheets (S2-12).
- Any API change.

## Capabilities

### New Capabilities

- `order-tracking`: the order list, its filters, and the order detail with its history.

### Modified Capabilities

- `portal-navigation`: Pedidos leaves the provisional state.

## Impact

- **Business:** the seller finds every order of their portfolio with its ERP number and history; managers and finance follow every seller (RN-08).
- **Security:** the portfolio filter and the access to each order are decided by `pta-api`; the screen only shows what it answers.
- **API contract:** reads `GET /api/v1/orders`, `GET /api/v1/orders/{id}`, and `GET /api/v1/orders/{id}/history` (`pta-api` S2-11), and reuses `POST /api/v1/orders/{id}/submit`.
- **Release order:** depends on the S2-09 web screen (`pta-web` #7) and on the `pta-api` S2-11 routes; it reaches `main` after both.
- **Documentation:** change summary in `docs/changes/add-order-list-and-detail-screens.md`.
