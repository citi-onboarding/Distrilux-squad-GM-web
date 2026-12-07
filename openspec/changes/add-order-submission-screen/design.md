## Context

`add-draft-order-screen` (S2-08) built the order screen on `/pedidos/novo?cliente=<code>`: `POST /api/v1/orders` opens or resumes the customer's open order, and every change answers the whole order, which replaces the cached one. `pta-api` S2-09 keeps that shape and adds the statuses of RN-12, `erpNumber`, `message`, `creditCheck`, and two routes: `submit` and `reopen`. Opening a customer's order now answers the open order in any status other than `ENVIADO`.

## Goals / Non-Goals

**Goals:** read the new response, send the order, and show each status with the action it allows.

**Non-Goals:** the order list and history (S2-11), polling while `ENVIANDO`, and any API change.

## Decisions

### 1. One response schema for every status

`draftSchema` becomes `orderSchema`, still a strict object: the five statuses, `erpNumber`, `message`, and `creditCheck` (the six cent figures). Strictness stays, so a contract change is still noticed; the cost is that the web must follow `pta-api` response changes, as it must now.

### 2. Same route, view chosen by status

The API answers the open order of any status from `POST /api/v1/orders`, so `/pedidos/novo?cliente=<code>` shows whatever the customer has open. The editable draft stays the S2-08 editor; the other statuses use one read-only view (heading, status, items, total, and the actions of the status). After `ENVIADO`, **Novo pedido** opens the same route, which creates a new draft (the sent order is no longer open); since the page stays mounted on the same key, the link forgets the cached sent order first, and a cached `ENVIADO` order is always read again on the next opening. Alternative rejected: a separate `/pedidos/:id` page, which belongs to S2-11 with the order list.

### 3. Submit and reopen are mutations that replace the cached order

Like the item changes, `submit` and `reopen` answer the whole order, which replaces the cached one under the customer's key. The message of the answer is the order's `message`, shown above the view. A `409` conflict, a `5xx`, or a failure without Problem Details refetches the order, since its status may have changed on the server.

### 4. The total sent is the total shown

`confirmedTotalCents` is the `totalCents` of the order shown. The API compares it with the ERP prices (RN-05); a difference comes back as `RASCUNHO` with the new total and the price message.

### 5. Not blocked on the screen by the synchronized credit

The summary keeps showing how much the order passes the synchronized credit, but the button stays available: the API decides on the ERP's current credit (ADR-0002, decision 9), which may have changed since the last synchronization. Only a customer who may not order (`canOrder` false) disables it, because the API would refuse at once.

### 6. No polling while sending

The sending is one synchronous request. `ENVIANDO` is only seen when another tab or person is sending, or a process stopped; **Atualizar** refetches, and the API turns an order left `ENVIANDO` for more than 5 minutes into `ERRO_ENVIO`.

## Risks / Trade-offs

- **Release order:** the current web screen refuses the S2-09 API answers; this change must reach `main` before or with that API version.
- **Long wait:** a long ERP outage holds the request for about a minute and a half before `ERRO_ENVIO`; the button shows the wait and cannot be pressed twice.
