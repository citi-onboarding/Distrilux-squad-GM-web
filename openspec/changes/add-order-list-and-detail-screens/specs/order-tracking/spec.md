## ADDED Requirements

### Requirement: Order list

`/pedidos` SHALL list the orders answered by `GET /api/v1/orders`, newest first, 20 per page. A `VENDEDOR` SHALL see the heading "Meus pedidos" and "Os pedidos que você criou, do mais recente para o mais antigo."; a `GERENTE` or `FINANCEIRO` SHALL see "Pedidos" and "Pedidos de todos os vendedores, do mais recente para o mais antigo.". The columns SHALL be Pedido (`#id`), Cliente, Vendedor (only for `GERENTE` and `FINANCEIRO`), Data (`dd/mm/aaaa`), Status (a badge: "Rascunho", "Bloqueado por crédito", "Enviando", "Enviado ao ERP", "Erro de envio"), Nº ERP ("—" when there is none), and Total (`R$`). Each row SHALL open `/pedidos/:id`. The page SHALL be kept in the address (`pagina`) with **Anterior** and **Próxima**. The portfolio is decided by `pta-api` (RN-08); the screen SHALL NOT filter orders itself. An order sent, reopened, or sent again from the builder or the detail SHALL show its new status the next time the list is opened in the same tab, without waiting for the list to expire.

#### Scenario: Seller sees their orders

- **WHEN** a `VENDEDOR` opens `/pedidos` and the API answers two orders, #1032 sent with ERP number 70001 and #1031 a draft
- **THEN** the page shows "Meus pedidos", #1032 before #1031, "Enviado ao ERP" with 70001, "Rascunho" with "—", and no Vendedor column

#### Scenario: Manager sees every seller

- **WHEN** a `GERENTE` opens `/pedidos`
- **THEN** the page shows "Pedidos" and the Vendedor column with each order's seller

#### Scenario: Opening an order

- **WHEN** the user selects the row of #1032
- **THEN** the portal opens `/pedidos/1032`

#### Scenario: Opening an order with the keyboard

- **WHEN** the user focuses the row of #1032 and presses Enter
- **THEN** the portal opens `/pedidos/1032`, and **Voltar** returns to the list it came from

#### Scenario: Order sent from the builder

- **WHEN** a seller opens `/pedidos` with draft #1031, continues building it, sends it, the API answers `ENVIADO`, and the seller opens `/pedidos` again
- **THEN** the list is asked again and shows #1031 as "Enviado ao ERP"

#### Scenario: Next page

- **WHEN** the API answers 45 orders and the user presses **Próxima**
- **THEN** the address carries `pagina=2`, the API is asked for `page=2`, and the page shows "Página 2 de 3"

#### Scenario: No orders

- **WHEN** the API answers no orders
- **THEN** the page shows "Nenhum pedido com esses filtros."

#### Scenario: List failure

- **WHEN** the API fails to answer the list
- **THEN** the page shows "Não foi possível carregar os pedidos." with **Tentar novamente**

### Requirement: Order list filters

The list SHALL have "Filtrar por cliente" (customer legal name or code, sent as `q`) and "Status" ("Todos os status" and the five statuses, sent as `status`). A `GERENTE` or `FINANCEIRO` SHALL also have "Vendedor" ("Todos os vendedores" and the sellers of the orders shown, sent as `vendedor`); the selected seller SHALL stay among the options while it is selected. A `VENDEDOR` SHALL NOT have "Vendedor". Filters SHALL be kept in the address (`busca`, `status`, `vendedor`), combine, and return to the first page when changed.

#### Scenario: Filter by customer and status

- **WHEN** a `VENDEDOR` types "juazeiro" and chooses "Erro de envio"
- **THEN** the API is asked with `q=juazeiro` and `status=ERRO_ENVIO`, and the address keeps both

#### Scenario: Manager filters by seller

- **WHEN** a `GERENTE` chooses "Patrícia Lins" under "Vendedor"
- **THEN** the API is asked with `vendedor=Patrícia Lins`, and "Patrícia Lins" stays selected even if the next page has no order of hers

#### Scenario: Seller has no seller filter

- **WHEN** a `VENDEDOR` opens `/pedidos`
- **THEN** there is no "Vendedor" filter

#### Scenario: Filters kept on return

- **WHEN** the user opens an order from a filtered list and presses **Voltar**
- **THEN** the list shows the same filters and page

### Requirement: Order detail

`/pedidos/:id` SHALL read `GET /api/v1/orders/{id}` and SHALL show **Voltar** (to the list it came from, or `/pedidos`), "Pedido #id" with the status badge, the customer, "Nº no ERP" with the number when the order has one, the API's `message` when there is one, the items (code, product, quantity, price, subtotal), and the total. An order of another portfolio (`403`) SHALL show "Este pedido é de outra carteira." and an unknown order (`404`) "Pedido não encontrado.". Any other failure SHALL show "Não foi possível abrir o pedido." with **Tentar novamente**.

#### Scenario: Sent order

- **WHEN** a `VENDEDOR` opens `/pedidos/1032`, sent with ERP number 70001 and a total of R$ 49.958,00
- **THEN** the page shows "Pedido #1032", "Enviado ao ERP", "Nº no ERP" 70001, the items, and R$ 49.958,00

#### Scenario: Another portfolio

- **WHEN** a `VENDEDOR` opens an order the API refuses with `403`
- **THEN** the page shows "Este pedido é de outra carteira."

#### Scenario: Unknown order

- **WHEN** the API answers `404`
- **THEN** the page shows "Pedido não encontrado."

### Requirement: Order status history

The detail SHALL read `GET /api/v1/orders/{id}/history` and show "Histórico de status", newest first. Each entry SHALL show the new status, "(antes: <status>)" except for the creation, the date and time (`dd/mm/aaaa às HH:MM`), the user's name, and the message when there is one. A failure of the history SHALL show "Não foi possível carregar o histórico." without hiding the order.

#### Scenario: History of a sent order

- **WHEN** the history is the creation by Patrícia Lins, then `RASCUNHO` → `ENVIANDO`, then `ENVIANDO` → `ENVIADO` with "Pedido enviado ao ERP com o número 70001."
- **THEN** the first entry is "Enviado ao ERP (antes: Enviando)" with the message, and the last is "Rascunho" without "(antes: …)", by Patrícia Lins

#### Scenario: History failure

- **WHEN** the order is answered and the history fails
- **THEN** the page shows the order and "Não foi possível carregar o histórico."

### Requirement: Order detail actions

A `VENDEDOR` or `GERENTE` SHALL see, on a `RASCUNHO` order, "Rascunho salvo. Continue de onde parou." with **Continuar montando**, which opens `/pedidos/novo?cliente=<code>`; and, on an `ERRO_ENVIO` order, **Tentar de novo**, which sends `POST /api/v1/orders/{id}/submit` with the total shown and then shows the order and history read again; the builder of that customer SHALL NOT keep showing the order as it was before. A `FINANCEIRO` SHALL see no action. Other statuses SHALL have no action on this page.

#### Scenario: Continue a draft

- **WHEN** a `VENDEDOR` presses **Continuar montando** on draft #1031 of customer C0003
- **THEN** the portal opens `/pedidos/novo?cliente=C0003`

#### Scenario: Try again after a sending error

- **WHEN** a `GERENTE` presses **Tentar de novo** on #1033 with a total of R$ 1.290,00 and the API answers `ENVIADO`
- **THEN** the request carries `confirmedTotalCents` `129000`, and the page shows "Enviado ao ERP" and the new history entry

#### Scenario: Builder after trying again from the detail

- **WHEN** a seller opened the builder of customer C0003 with order #1033 in `ERRO_ENVIO`, then presses **Tentar de novo** on `/pedidos/1033` and the API answers `ENVIADO`
- **THEN** opening the builder of C0003 again does not show #1033 as "Erro de envio"

#### Scenario: Finance only reads

- **WHEN** a `FINANCEIRO` opens a draft and an order with a sending error
- **THEN** neither **Continuar montando** nor **Tentar de novo** is shown

### Requirement: Accessible order screens

Both screens SHALL have no horizontal page overflow at `390 px` (tables scroll inside their box) and zero WCAG 2.1 A and AA violations in an automated audit; the filters SHALL have visible labels.

#### Scenario: Phone and audit

- **WHEN** `/pedidos` and `/pedidos/:id` are opened at `390 px` and scanned
- **THEN** neither page scrolls sideways and the audit finds no violation
