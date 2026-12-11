## ADDED Requirements

### Requirement: Forward a blocked order to finance

A `VENDEDOR` or `GERENTE` SHALL see, on a `BLOQUEADO_CREDITO` order, on the order detail and on the order builder, the field "Justificativa para o financeiro" and **Encaminhar ao financeiro**. Pressing it with a justification SHALL send `POST /api/v1/orders/{id}/forward` with the trimmed justification and show the order answered, "Aguardando financeiro". An empty or blank justification SHALL show "Escreva a justificativa para encaminhar." and send nothing. A refusal of the API SHALL show its message. The detail SHALL show, above the field, "Pedido barrado por crédito e ainda não encaminhado" with the total, the available credit, and how much it passes by.

#### Scenario: Seller forwards from the detail

- **WHEN** a `VENDEDOR` opens blocked order #1034, writes "Cliente antigo, paga em dia", and presses **Encaminhar ao financeiro**
- **THEN** the request carries that justification, and the page shows "Aguardando financeiro" and "Aguardando a decisão do financeiro."

#### Scenario: Justification missing

- **WHEN** a `VENDEDOR` presses **Encaminhar ao financeiro** with only spaces in the field
- **THEN** the page shows "Escreva a justificativa para encaminhar." and no request is sent

#### Scenario: Forward from the builder

- **WHEN** a seller's sending is blocked by credit in the builder and the seller forwards it with a justification
- **THEN** the builder shows the order "Aguardando financeiro"

#### Scenario: Finance does not forward

- **WHEN** a `FINANCEIRO` opens a blocked order
- **THEN** **Encaminhar ao financeiro** is not shown

### Requirement: Finance queue screen

`/fila` SHALL show "Fila do financeiro", "Pedidos barrados por crédito que os vendedores encaminharam. Aprovar envia o pedido ao ERP.", and how many are waiting ("N aguardando"), then one card per order answered by `GET /api/v1/finance-queue`, in the order answered: `#id` and customer, "<seller> · encaminhado em dd/mm às hh:mm" (America/Recife), the justification in quotes, Total, Disponível, and Passou (in `R$`), and **Abrir e decidir**, which opens `/pedidos/:id`. **Voltar** on that detail SHALL return to `/fila`. With no order, the page SHALL show "Nenhum pedido aguardando decisão" and "Quando um vendedor encaminhar um pedido barrado por crédito, ele aparece aqui.". A failed reading SHALL show "Não foi possível carregar a fila." with **Tentar novamente**.

#### Scenario: Two orders waiting

- **WHEN** a `FINANCEIRO` opens `/fila` with #1034 (Elétrica Juazeiro, total R$ 51.351,20, available R$ 50.299,52) and #1040 waiting
- **THEN** the page shows "2 aguardando", #1034 first with "R$ 51.351,20", "R$ 50.299,52", "R$ 1.051,68", and its justification

#### Scenario: Open and decide

- **WHEN** a `FINANCEIRO` presses **Abrir e decidir** on #1034 and then **Voltar**
- **THEN** the portal opens `/pedidos/1034` and then returns to `/fila`

#### Scenario: Empty queue

- **WHEN** a `FINANCEIRO` opens `/fila` with no order waiting
- **THEN** the page shows "Nenhum pedido aguardando decisão"

### Requirement: Finance decides on the order

A `FINANCEIRO` SHALL see, on an `AGUARDANDO_FINANCEIRO` order, "Decisão do financeiro" with the total, the available credit, how much it passes by, the credit limit, the open amount, and the overdue amount, **Recusar**, and **Aprovar e enviar ao ERP**, and the seller's justification under "Justificativa do vendedor". **Aprovar e enviar ao ERP** SHALL send `POST /api/v1/orders/{id}/approve` with the total shown and show the order and history answered. **Recusar** SHALL open the dialog "Recusar pedido #id" with "O vendedor vai ver o motivo no pedido.", the field "Motivo", **Cancelar**, and **Recusar pedido**; an empty reason SHALL show "Escreva o motivo da recusa." and send nothing; a reason SHALL send `POST /api/v1/orders/{id}/refuse` and close the dialog. Sellers and managers SHALL NOT see the decision.

#### Scenario: Finance approves

- **WHEN** a `FINANCEIRO` presses **Aprovar e enviar ao ERP** on #1034 with total R$ 51.351,20 and the API answers `ENVIADO` with number 70002
- **THEN** the request carries `confirmedTotalCents` `5135120`, and the page shows "Enviado ao ERP" and "70002"

#### Scenario: Finance refuses with a reason

- **WHEN** a `FINANCEIRO` presses **Recusar**, writes "Títulos vencidos há mais de 60 dias", and presses **Recusar pedido**
- **THEN** the request carries that reason, the dialog closes, and the page shows "Recusado" and the reason

#### Scenario: Reason missing

- **WHEN** a `FINANCEIRO` presses **Recusar pedido** with an empty reason
- **THEN** the dialog shows "Escreva o motivo da recusa." and no request is sent

#### Scenario: Order decided by someone else

- **WHEN** a `FINANCEIRO` refuses #1034 in the dialog, the API answers `409` because another user approved it, and the order read again is `ENVIADO`
- **THEN** the dialog closes and the page shows the refusal of the API and the order sent

#### Scenario: Seller waits

- **WHEN** a `VENDEDOR` opens an `AGUARDANDO_FINANCEIRO` order
- **THEN** the page shows "Aguardando a decisão do financeiro." and the justification, without the decision

### Requirement: Refused order for the seller

On a `RECUSADO` order, the detail SHALL show "Recusado pelo financeiro." with "Motivo: <reason>" and the seller's justification; a `VENDEDOR` or `GERENTE` SHALL also see **Abrir pedido novo**, which opens `/pedidos/novo?cliente=<code>`.

#### Scenario: Seller sees the reason

- **WHEN** a `VENDEDOR` opens refused order #1034
- **THEN** the page shows "Recusado pelo financeiro.", "Motivo: Títulos vencidos há mais de 60 dias", and **Abrir pedido novo**

### Requirement: Finance queue statuses

The statuses `AGUARDANDO_FINANCEIRO` and `RECUSADO` SHALL read "Aguardando financeiro" (warning tone) and "Recusado" (danger tone) in the order list, its status filter, the detail, and the history.

#### Scenario: Filter refused orders

- **WHEN** a `GERENTE` filters the list by "Recusado"
- **THEN** the request carries `status=RECUSADO` and the rows show "Recusado"
