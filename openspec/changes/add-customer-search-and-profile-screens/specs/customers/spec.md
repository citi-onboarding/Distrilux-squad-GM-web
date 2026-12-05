## ADDED Requirements

### Requirement: Customer search screen

`/clientes` SHALL show the customer search for `VENDEDOR`, `GERENTE`, and `FINANCEIRO`, reading `GET /api/v1/customers`. It SHALL have one labelled field with the placeholder `"Buscar por nome, código ou CNPJ (com ou sem pontuação)"` and a **Buscar** button; the search SHALL run when the user presses Enter or **Buscar**, not while typing, and the search text and page SHALL be kept in the address as `busca` and `pagina`. The search text SHALL hold at most 100 characters, the limit the API accepts, both when typed and when read from the address. The results table SHALL show Código, Razão social, CNPJ formatted as `00.000.000/0000-00`, Cidade/UF, Status in text, and Limite disponível in reais; the Vendedor column SHALL be shown to `GERENTE` and `FINANCEIRO` and hidden from `VENDEDOR`. A `VENDEDOR` SHALL read `"Mostrando só a sua carteira."`; the other roles SHALL read `"Clientes de todas as carteiras."`. Each customer SHALL open its profile at `/clientes/<code>`.

#### Scenario: Seller sees their portfolio

- **WHEN** an authenticated `VENDEDOR` opens `/clientes`
- **THEN** the screen reads "Mostrando só a sua carteira.", shows the search field with the placeholder "Buscar por nome, código ou CNPJ (com ou sem pontuação)", lists the customers returned by the API with code, legal name, formatted CNPJ, city/state, status, and available credit in reais, and shows no Vendedor column

#### Scenario: Manager sees every portfolio

- **WHEN** an authenticated `GERENTE` or `FINANCEIRO` opens `/clientes`
- **THEN** the screen reads "Clientes de todas as carteiras." and the table shows the Vendedor column

#### Scenario: Search runs on Enter or Buscar

- **WHEN** the user types `"12.345.678/0001-90"` and presses Enter, or types `"atacado"` and presses **Buscar**
- **THEN** the screen requests `GET /api/v1/customers?q=<text>&page=1`, the address carries `busca=<text>`, and no request is sent while typing

#### Scenario: Search text limited to 100 characters

- **WHEN** the user types 120 characters in the field and presses Enter, or opens `/clientes` with a `busca` of 120 characters
- **THEN** the field holds the first 100 characters and the screen requests the search with those 100 characters

#### Scenario: Search kept after reload and back

- **WHEN** the user opens `/clientes?busca=atacado&pagina=2`, opens a customer, and goes back
- **THEN** the field shows "atacado" and the screen shows page 2 of that search

#### Scenario: Customer without available credit

- **WHEN** the API returns `availableCents` as `null` for a customer
- **THEN** the Limite disponível cell shows "—"

#### Scenario: Customer opens its profile

- **WHEN** the user activates the row or the code of customer `C0003`
- **THEN** the portal opens `/clientes/C0003`

### Requirement: Customer search pages and states

The search SHALL show 50 customers per page with the total found and **Anterior** and **Próxima** buttons, disabled on the first and last page. It SHALL show a loading state while the request runs, `"Nenhum cliente encontrado na sua busca."` when a search finds nothing, `"Nenhum cliente encontrado."` when there is no search and no customer, and `"Não foi possível carregar os clientes."` with a **Tentar novamente** action when the request fails.

#### Scenario: Next page

- **WHEN** the API reports 120 customers and the user presses **Próxima** on page 1
- **THEN** the screen requests page 2, the address carries `pagina=2`, and **Anterior** becomes enabled

#### Scenario: Last page

- **WHEN** the screen shows page 3 of 120 customers
- **THEN** **Próxima** is disabled

#### Scenario: Search finds nothing

- **WHEN** the API returns no customer for the search "zzz"
- **THEN** the screen shows "Nenhum cliente encontrado na sua busca."

#### Scenario: Search fails

- **WHEN** `GET /api/v1/customers` fails with a server error
- **THEN** the screen shows "Não foi possível carregar os clientes." and **Tentar novamente** repeats the request

### Requirement: Customer profile screen

`/clientes/<code>` SHALL show the customer profile for `VENDEDOR`, `GERENTE`, and `FINANCEIRO`, reading `GET /api/v1/customers/<code>` with the code URL-encoded. It SHALL show a link `"← Clientes"` back to the search, the legal name as the main heading with the status in text, the code, the formatted CNPJ, the segment, the city/state, the seller, and the time of the data as `"Dados de dd/mm/aaaa HH:MM"` in America/Recife time, or `"Dados ainda não sincronizados com o ERP."` when the API has no time. It SHALL show the outdated-data warning of the Clientes area. The risk and call blocks SHALL be visible with `"Chega na Sprint 3"` and no data, and **Pedidos deste cliente no portal** SHALL read `"Nenhum pedido no portal ainda."` while the API returns no order.

#### Scenario: Profile identifies the customer

- **WHEN** a seller opens `/clientes/C0003`
- **THEN** the heading is the customer's legal name, the status reads in text, and the code, formatted CNPJ, segment, city/state, seller, and "Dados de 04/12/2026 18:49" are shown

#### Scenario: Data never synchronized

- **WHEN** the API returns `dataAsOf` as `null`
- **THEN** the profile reads "Dados ainda não sincronizados com o ERP."

#### Scenario: Sprint 3 blocks and empty orders

- **WHEN** the profile loads
- **THEN** the risk and call blocks show "Chega na Sprint 3" without data and the orders block reads "Nenhum pedido no portal ainda."

#### Scenario: Outdated customer data on the profile

- **WHEN** receivables last synchronized more than one hour ago and the user opens a profile
- **THEN** the profile shows the outdated-data warning naming "títulos"

### Requirement: Credit breakdown and overdue receivables

The profile SHALL show the credit as limit, minus open, minus overdue, equals available, each in reais from integer cents. It SHALL list the overdue receivables with Título, Parcela, Vencimento as `dd/mm/aaaa`, Dias de atraso, and Valor in reais, in the order returned by the API, or `"Nenhum título vencido."` when there is none.

#### Scenario: Credit in reais

- **WHEN** the API returns a limit of `5000000`, open `1250000`, overdue `320000`, and available `3430000` cents
- **THEN** the profile shows R$ 50.000,00 − R$ 12.500,00 − R$ 3.200,00 = R$ 34.300,00

#### Scenario: Overdue receivables listed

- **WHEN** the API returns a receivable due on `2026-11-20`, 14 days overdue, of `320000` cents
- **THEN** the table shows its number, installment, "20/11/2026", "14", and "R$ 3.200,00"

#### Scenario: No overdue receivable

- **WHEN** the API returns no overdue receivable
- **THEN** the profile reads "Nenhum título vencido."

### Requirement: New order from the profile

When the API says the customer can order (`credit.canOrder`), **Novo pedido** SHALL be a link to `/pedidos/novo?cliente=<code>`. Otherwise **Novo pedido** SHALL be disabled and the block reason from the API (`credit.orderBlock.message`) SHALL be shown as visible text associated with the button.

#### Scenario: Active customer

- **WHEN** the profile of an active customer with `canOrder` true loads
- **THEN** **Novo pedido** is a link to `/pedidos/novo?cliente=C0003`

#### Scenario: Blocked customer

- **WHEN** the profile of a customer with `canOrder` false and the block message "Cliente bloqueado no ERP." loads
- **THEN** **Novo pedido** is disabled and "Cliente bloqueado no ERP." is shown next to it and announced as its description

### Requirement: Profile errors

The profile SHALL show `"Este registro é de outra carteira."` when the API answers `403`, `"Cliente não encontrado."` when it answers `404`, both with a link back to Clientes and without retry, and `"Não foi possível carregar este cliente."` with **Tentar novamente** for any other failure. It SHALL show a loading state while the request runs.

#### Scenario: Another seller's customer

- **WHEN** a seller opens the profile of a customer of another portfolio and the API answers `403`
- **THEN** the screen shows "Este registro é de outra carteira." with a link to Clientes and no customer data

#### Scenario: Unknown code

- **WHEN** the API answers `404` for `/clientes/C9999`
- **THEN** the screen shows "Cliente não encontrado." with a link to Clientes

#### Scenario: Profile fails

- **WHEN** `GET /api/v1/customers/C0003` fails with a server error
- **THEN** the screen shows "Não foi possível carregar este cliente." and **Tentar novamente** repeats the request

#### Scenario: Profile loading

- **WHEN** `GET /api/v1/customers/C0003` has not answered yet
- **THEN** the screen shows "Carregando cliente..."

### Requirement: Accessible customer screens

The customer search and profile SHALL have no automated accessibility violations at desktop width and at `390 px`, and every table SHALL have a caption.

#### Scenario: Automated accessibility scan

- **WHEN** an automated accessibility scan runs on `/clientes` and `/clientes/C0003` at desktop width and at `390 px`
- **THEN** it reports no violations
