## ADDED Requirements

### Requirement: Order response in every status

The screen SHALL read the order answered by `pta-api` (`OrderResponse`) with any of the statuses `RASCUNHO`, `BLOQUEADO_CREDITO`, `ENVIANDO`, `ENVIADO`, and `ERRO_ENVIO`, and with `erpNumber`, `message`, and `creditCheck` (each possibly `null`). An answer outside that contract SHALL still be refused as a broken contract.

#### Scenario: Draft opened with the current API

- **WHEN** the API opens a draft and answers it with `erpNumber`, `message`, and `creditCheck` set to `null`
- **THEN** the screen shows the draft as before

#### Scenario: Contract broken

- **WHEN** the API answers an order with an unknown status
- **THEN** the screen shows "Não foi possível abrir o pedido." with **Tentar novamente**

### Requirement: Sending the order to the ERP

A `RASCUNHO` order SHALL have **Enviar ao ERP** in the summary. It SHALL send `POST /api/v1/orders/{id}/submit` with `confirmedTotalCents` equal to the total shown, show "Enviando ao ERP..." while waiting, and show the order the API answers, with its `message`. **Enviar ao ERP** SHALL be unavailable when the order has no items, while a change is being saved, while it is sending, and when the customer may not order (`credit.canOrder` false). A total above the available credit SHALL NOT disable it: the API checks the ERP's current credit. A quantity still being saved SHALL be saved before the sending, which then carries the saved total. The refusal of a sending SHALL disappear once a change to the draft is saved.

#### Scenario: Order sent

- **WHEN** a seller sends an order of R$ 49.958,00 for Elétrica Juazeiro and the API answers `ENVIADO` with `erpNumber` `70001`
- **THEN** the request carries `confirmedTotalCents` `4995800`, and the screen shows "Enviado ao ERP" with "Nº no ERP 70001"

#### Scenario: Waiting for the ERP

- **WHEN** the seller sends the order and the API has not answered yet
- **THEN** the button shows "Enviando ao ERP...", it cannot be pressed again, and the items cannot be changed

#### Scenario: Quantity typed right before sending

- **WHEN** the seller types a new quantity and presses **Enviar ao ERP** before it is saved
- **THEN** the quantity is saved first, and the request carries the new total

#### Scenario: Empty order

- **WHEN** the draft has no items
- **THEN** **Enviar ao ERP** is unavailable

#### Scenario: Above the synchronized credit

- **WHEN** the draft's total passes the available credit shown
- **THEN** **Enviar ao ERP** is available, and the summary still shows how much it passes

#### Scenario: Prices changed in the ERP

- **WHEN** the API answers `RASCUNHO` with the message "Os preços de alguns itens mudaram no ERP. Confira o novo total e envie de novo." and a new total
- **THEN** the screen shows that message in a warning, the new total, and the editable draft

#### Scenario: Refusal of the sending

- **WHEN** the API refuses the sending with `422` "O pedido tem produtos inativos: P00009. Remova-os antes de enviar."
- **THEN** the screen shows that message and the draft stays editable

#### Scenario: Refusal fixed

- **WHEN** the API refused the sending with `422` and the seller then removes an item
- **THEN** the refusal disappears once the change is saved

#### Scenario: Sending not allowed

- **WHEN** the API refuses the sending with `403` "Cliente fora da sua carteira."
- **THEN** the screen shows that message and the draft stays editable

#### Scenario: Order changed while it was checked

- **WHEN** the API answers `409` "O pedido mudou enquanto era conferido. Confira e envie de novo."
- **THEN** the screen shows that message, opens the order again, and shows the order as the API answers it

#### Scenario: Sending fails without an answer

- **WHEN** the request fails without a Problem Details answer, or the API answers a `5xx`
- **THEN** the screen shows "Não foi possível enviar o pedido. Tente de novo." (or the API's message), opens the order again, and shows the order as the API answers it

### Requirement: Order blocked by credit

A `BLOQUEADO_CREDITO` order SHALL be shown read-only with the heading `"Pedido #<id> · <legal name>"`, the status "Bloqueado por crédito", its items and total, and, from `creditCheck`, the limit, the open amount, the overdue amount, the available credit, and how much the order passes. **Ajustar pedido** SHALL send `POST /api/v1/orders/{id}/reopen` and show the draft the API answers, editable, with its message.

#### Scenario: Blocked order

- **WHEN** the API answers `BLOQUEADO_CREDITO` for a total of R$ 51.351,20 with R$ 50.299,52 available
- **THEN** the screen shows "Bloqueado por crédito", "Total do pedido R$ 51.351,20", "Disponível R$ 50.299,52", and "Passou do limite R$ 1.051,68", with no quantity field, remove button, or product search

#### Scenario: Seller adjusts the blocked order

- **WHEN** the seller presses **Ajustar pedido**
- **THEN** the API reopens the order and the screen shows the editable draft with "Pedido reaberto para ajuste."

### Requirement: Order sent to the ERP

An `ENVIADO` order SHALL be shown read-only with the heading `"Pedido #<id> · <legal name>"`, the status "Enviado ao ERP", its items and total, "Nº no ERP <number>", and "Disponível após o pedido", with links to the customer and to a new order for that customer. **Novo pedido** SHALL open the customer's order again, which the API answers as a new draft.

#### Scenario: Sent order

- **WHEN** the API answers `ENVIADO` with `erpNumber` `70001`, a total of R$ 49.958,00, and R$ 341,52 available after the order
- **THEN** the screen shows "Enviado ao ERP", "Nº no ERP 70001", "Disponível após o pedido R$ 341,52", "Voltar para o cliente", and "Novo pedido"

#### Scenario: New order after a sent one

- **WHEN** the seller presses **Novo pedido** on a sent order
- **THEN** the screen opens the customer's order again and shows the new editable draft

### Requirement: Sending errors and an unfinished sending

An `ERRO_ENVIO` order SHALL be shown read-only with the API's `message` in a danger banner and **Tentar de novo**, which sends `POST /api/v1/orders/{id}/submit` again with the total shown. An `ENVIANDO` order SHALL be shown read-only with "Enviando ao ERP..." and **Atualizar**, which opens the order again.

#### Scenario: ERP did not confirm the order

- **WHEN** the API answers `ERRO_ENVIO` with "O ERP não confirmou o pedido. Tente de novo: reenviar não cria pedido em dobro."
- **THEN** the screen shows that message and **Tentar de novo**, and the items cannot be changed

#### Scenario: Trying again

- **WHEN** the seller presses **Tentar de novo** and the API answers `ENVIADO` with `erpNumber` `70001`
- **THEN** the screen shows "Enviado ao ERP" with "Nº no ERP 70001"

#### Scenario: Order still sending

- **WHEN** the seller opens a customer whose order is `ENVIANDO`
- **THEN** the screen shows "Enviando ao ERP...", and **Atualizar** opens the order again and shows it as the API answers it

### Requirement: Status change announced

When a sending or a reopening changes the order's status, the keyboard focus SHALL move to the page heading, so keyboard and screen reader users learn the new view. Opening the screen SHALL NOT move the focus.

#### Scenario: Order sent with the keyboard

- **WHEN** the seller sends the order and the API answers `ENVIADO`
- **THEN** the focus is on the heading "Pedido #<id> · <legal name>"

#### Scenario: Blocked order reopened

- **WHEN** the seller presses **Ajustar pedido**
- **THEN** the focus is on the heading "Novo pedido · <legal name>"
