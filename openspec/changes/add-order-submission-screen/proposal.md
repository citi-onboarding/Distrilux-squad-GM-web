## Why

The seller builds the order on the screen (S2-08) but cannot send it. `pta-api` now sends an order to the ERP with fresh credit and price checks (`submit-order-to-erp`, S2-09 API, `pta-api` #8): `POST /api/v1/orders/{id}/submit`, `POST /api/v1/orders/{id}/reopen`, and an order response with five statuses (RN-12), `erpNumber`, `message`, and `creditCheck`. The screen validates that response strictly and accepts only `RASCUNHO`, so with the current `pta-api` `develop` it can no longer open any order: this change must ship before that `pta-api` version reaches the test environment.

The sprint plan's call of 05/12 shows this flow (screens 5 and 6): an order above the limit is blocked with the limit, the total, and how much it passes; after an adjustment it is sent and shows the ERP number.

## What Changes

- The order response is read with every status and the new fields, so the draft screen opens again with the current API.
- **Enviar ao ERP** in the summary sends the total shown on the screen (`confirmedTotalCents`) and waits with "Enviando ao ERP...".
- The screen follows the order's status on the same route (`/pedidos/novo?cliente=<code>`, which opens the customer's open order in any status):
  - `RASCUNHO`: editable, with the message of the last outcome (price changed, refusal, product deactivated) when there is one.
  - `BLOQUEADO_CREDITO`: read-only, with the limit, the open and overdue amounts, the available credit, the total, and how much it passes; **Ajustar pedido** reopens it as a draft.
  - `ENVIADO`: read-only, "Enviado ao ERP" with the ERP number and the available credit after the order; links back to the customer and to a new order.
  - `ERRO_ENVIO`: read-only, with the API's message and **Tentar de novo**.
  - `ENVIANDO`: read-only, "Enviando ao ERP..." with **Atualizar**.
- Refusals of the sending (`409`, `422`, `403`) are shown in Portuguese; a conflict ("O pedido mudou enquanto era conferido.") reloads the order.

In scope: the order screen, the `features/orders` API reading, and tests.

Out of scope / non-goals:

- The order list and the status history (S2-11).
- The finance queue and the mobile app.
- Any API change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders` (from `add-draft-order-screen`): sending to the ERP and the order statuses.

## Impact

- **Business:** the seller sends the order from the portal and sees at once whether it was sent (with the ERP number), blocked by credit, or must be checked again; resending never duplicates the order in the ERP (RN-07).
- **Security:** statuses, credit, prices, and the ERP number are decided by the server; the screen only shows what the API returns and sends only the total it shows.
- **API contract:** unchanged; adds `POST /api/v1/orders/{id}/submit` and `POST /api/v1/orders/{id}/reopen` to the routes already used. The order response schema follows `OrderResponse` of `pta-api`.
- **Release order:** this change must reach `main` together with or before the `pta-api` order submission; the current web screen refuses that API's answers.
- **Documentation:** change summary in `docs/changes/add-order-submission-screen.md`.
