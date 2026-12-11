## Context

The order detail (`order-detail-page.tsx`) reads one order and its history and offers **Continuar montando** and **Tentar de novo** to sellers and managers. The builder shows a non-draft order with `OrderView` (blocked: **Ajustar pedido**). `/fila` renders `PortalSectionPage` with the Sprint 3 placeholder. The prototype (Portal web · navegável) has the Fila do financeiro, the decision card on the detail, and the modal "Recusar pedido".

## Decisions

### 1. One forward form

`ForwardToFinance` (orders feature): a labelled textarea "Justificativa para o financeiro" and **Encaminhar ao financeiro**. An empty or blank justification shows "Escreva a justificativa para encaminhar." and sends nothing. Used by the detail (card "Pedido barrado por crédito e ainda não encaminhado", with total, available, and excess) and by `OrderView` on a blocked order, beside **Ajustar pedido**.

### 2. Actions on the detail

One mutation hook for the detail actions (`useOrderDetailAction`): try again, forward, approve, refuse. The answer replaces the cached order and the builder's copy, and the history, the lists, and the queue are read again; after a conflict or a failure without an answer, they are all read again. **Tentar de novo** keeps its behavior.

### 3. Finance decision

Only `FINANCEIRO` sees the decision card, on `AGUARDANDO_FINANCEIRO`. **Aprovar e enviar ao ERP** sends the total shown as `confirmedTotalCents`. **Recusar** opens the shared `Dialog` (`role="dialog"`, labelled by its heading, focus moves into the dialog and Tab reaches the reason first, Escape closes) with "O vendedor vai ver o motivo no pedido."; an empty reason shows "Escreva o motivo da recusa.". The dialog is mounted only while the order waits for finance: **Cancelar** forgets the reason typed, and when another user decided the order meanwhile, the order read again closes it and its refusal shows on the page. A refusal of the API while it is open shows only inside it. The outcome message of the API shows in the status banner.

### 4. Queue page

`/fila` reads `GET /api/v1/finance-queue` (stale after 30 s, like the list). Each card links to `/pedidos/:id` with `from: "/fila"`, so **Voltar** on the detail returns to the queue. The detail accepts `/fila` as a back address.

### 5. Tolerant answer

`justification` and `refusalReason` default to `null` when absent: the web may be served before the API on a deploy.
