## Why

S3-14 (US-008, Could): a seller forwards an order blocked by credit to finance with a justification, and finance approves it (the order goes to the ERP) or refuses it with a reason the seller sees. A refused order is discarded: the seller opens a new one (Henrique, 2026-12-04). `pta-api` adds the statuses `AGUARDANDO_FINANCEIRO` and `RECUSADO`, `POST /api/v1/orders/{id}/forward`, `GET /api/v1/finance-queue`, and `POST /api/v1/orders/{id}/approve` and `/refuse` (change `add-finance-queue` in pta-api). Today `/fila` is a "Chega na Sprint 3" placeholder.

## What Changes

- A blocked order shows **Encaminhar ao financeiro** with a required justification, on the order detail (`/pedidos/:id`) and on the order builder after the sending was blocked.
- `/fila` becomes the Fila do financeiro: the orders waiting, the longest waiting first, each with customer, seller, when it was forwarded, the justification, total, available credit, how much it passes by, and **Abrir e decidir**.
- On an order waiting for finance, finance sees the decision card (total, available, excess, limit, open, overdue) with **Aprovar e enviar ao ERP** and **Recusar**; **Recusar** opens the modal "Recusar pedido" with a required reason.
- The seller sees "Aguardando a decisão do financeiro." on a waiting order and "Recusado pelo financeiro." with the reason on a refused one, with **Abrir pedido novo**. The seller's justification shows on both.
- The statuses read "Aguardando financeiro" and "Recusado" in the list, its filter, the detail, and the history.

Non-goals: a counter on the menu item, notifications, undoing a refusal.

## Capabilities

### New Capabilities

- `finance-queue`: forwarding, the finance queue screen, the finance decision, and what the seller sees after it.

### Modified Capabilities

- `portal-navigation`: `/fila` leaves the "Chega na Sprint 3" areas.

## Impact

- **Screens:** `/fila` (new page), `/pedidos/:id` (forward, decision, waiting and refused states), the order builder (forward after a block).
- **API contract:** the order answer gains `justification` and `refusalReason`; read as `null` when absent, so the screens keep working if this version is served before the API.
- **Deploy order:** merge and release pta-api first; the new actions answer `404` on an older API.
- **Documentation:** change summary; ADR decision evaluated at closing.
