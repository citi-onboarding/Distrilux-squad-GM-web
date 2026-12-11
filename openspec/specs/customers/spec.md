# customers Specification

## Purpose

Lets sales, finance, and management users consult a customer's profile — who the customer is, its standing, its credit, how fresh the data is, and which receivables are pending — in one screen.

## Requirements

### Requirement: Customer identification

The customer profile SHALL identify the customer by its trade name as the page's main heading and SHALL show its legal name, its customer code, and its CNPJ formatted as `00.000.000/0000-00`.

#### Scenario: Profile identifies the customer

- **WHEN** the user opens the profile of a customer whose trade name is "Mercado Boa Vista", legal name is "Boa Vista Comércio de Alimentos Ltda.", code is "C0042", and CNPJ is "12345678000195"
- **THEN** the page's main heading reads "Mercado Boa Vista"
- **AND** the legal name "Boa Vista Comércio de Alimentos Ltda." is shown
- **AND** the code "C0042" is shown
- **AND** the CNPJ is shown as "12.345.678/0001-95"

### Requirement: Customer status in text

The customer profile SHALL show the customer's status as a Brazilian Portuguese text label — "Ativo", "Bloqueado", or "Inativo" — so the status is never conveyed by color alone.

#### Scenario: Blocked customer

- **WHEN** the user opens the profile of a blocked customer
- **THEN** the status label reads "Bloqueado"

#### Scenario: Active customer

- **WHEN** the user opens the profile of an active customer
- **THEN** the status label reads "Ativo"

### Requirement: Credit summary

The customer profile SHALL show the customer's credit limit, credit used, and credit available, each formatted as Brazilian reais (`pt-BR`).

#### Scenario: Credit values in reais

- **WHEN** the user opens the profile of a customer with a credit limit of 5000000 cents, credit used of 3275050 cents, and credit available of 1724950 cents
- **THEN** the credit limit reads "R$ 50.000,00"
- **AND** the credit used reads "R$ 32.750,50"
- **AND** the credit available reads "R$ 17.249,50"

### Requirement: Last synchronization time

The customer profile SHALL show when the customer's data was last synchronized with the ERP, in Brasília time (`America/Sao_Paulo`), formatted as `DD/MM/AAAA HH:mm`.

#### Scenario: Synchronization time shown in Brasília time

- **WHEN** the user opens the profile of a customer last synchronized at `2026-11-28T00:40:00Z`
- **THEN** the last synchronization reads "27/11/2026 21:40"

### Requirement: Receivables list

The customer profile SHALL list the customer's receivables with document number, due date (`DD/MM/AAAA`), amount in reais, and status in Brazilian Portuguese text ("Em aberto", "Vencido", or "Pago"), and SHALL announce how many receivables are listed.

#### Scenario: All receivables listed

- **WHEN** the user opens the profile of a customer with three receivables
- **THEN** the three receivables are listed with document number, due date, amount, and status
- **AND** the screen announces "3 títulos"

### Requirement: Receivables filters

The customer profile SHALL let the user narrow the receivables list by status and by part of the document number, SHALL apply both filters together, and SHALL tell the user when no receivable matches.

#### Scenario: Filter by status

- **WHEN** the user selects the status "Vencido"
- **THEN** only overdue receivables are listed
- **AND** the screen announces how many receivables are listed

#### Scenario: Filter by document number

- **WHEN** the user types part of a document number, in any letter case
- **THEN** only receivables whose document number contains that text are listed

#### Scenario: No receivable matches

- **WHEN** the selected filters match no receivable
- **THEN** the message "Nenhum título encontrado para os filtros selecionados." is shown instead of the list

### Requirement: Labelled fields

Every data value and every input on the customer profile SHALL have a visible Brazilian Portuguese text label that is programmatically associated with it, and an input's helper text SHALL be exposed as its accessible description.

#### Scenario: Data values are labelled

- **WHEN** the user opens the customer profile
- **THEN** each identification, credit, contact, and synchronization value is presented under its own visible label

#### Scenario: Filters are labelled

- **WHEN** the user opens the customer profile
- **THEN** the status filter's accessible name is "Situação"
- **AND** the document filter's accessible name is "Número do título"
- **AND** the document filter's accessible description is its visible helper text

### Requirement: Accessible profile page

The customer profile SHALL have no automatically detectable WCAG 2.1 level A or AA violation, and SHALL present all UI copy in Brazilian Portuguese matching the document language (`pt-BR`).

#### Scenario: Automated accessibility scan

- **WHEN** an automated WCAG 2.1 A and AA scan runs against the rendered customer profile
- **THEN** it reports no violation

#### Scenario: Content language

- **WHEN** the customer profile is rendered
- **THEN** the document language is Brazilian Portuguese (`pt-BR`) matching all interface copy

### Requirement: On-demand customer refresh from the profile screen

The customer profile screen (`/clientes/:code`) SHALL provide an **"Atualizar do ERP"** action for authorized users (`VENDEDOR`, `GERENTE`, and `FINANCEIRO`). Activating it SHALL send `POST /api/v1/customers/:code/refresh` with the customer code URL-encoded and disable the control with the label **"Atualizando..."** while the request is pending.

When the request succeeds (`200`), the screen SHALL validate the returned profile contract, immediately update the displayed customer fields, credit breakdown, overdue receivables, and data timestamp (`"Dados de dd/mm/aaaa HH:MM"` in America/Recife time), invalidate cached customer search listings so returning to `/clientes` reflects fresh figures, and show a confirmation message containing the refreshed date and time.

When the API responds `403` (for example, when the customer was reassigned to another seller's portfolio in the ERP during refresh), the screen SHALL stop showing the previous customer profile and SHALL show `"Este registro é de outra carteira."` with a link back to `/clientes`.

When the API responds `429` (ERP usage limit), `503` (ERP unavailable), `404`, any other error status, or a network error, the screen SHALL keep all previously displayed customer fields, credit values, receivables, and `dataAsOf` timestamp unchanged, and SHALL display an alert stating it could not update now together with the timestamp of the data still shown (`"Não foi possível atualizar agora. Mostrando dados de dd/mm/aaaa HH:MM."`, noting the ERP usage limit when `429`, or stating that the data has not yet been synchronized when `dataAsOf` is null).

#### Scenario: Successful refresh updates profile data and timestamp

- **WHEN** a user opens `/clientes/C0003` showing data from `11/12/2026 10:00`, activates "Atualizar do ERP", and `POST /api/v1/customers/C0003/refresh` answers `200` with updated credit, overdue receivables, and `dataAsOf` `2026-12-11T14:18:00.000Z`
- **THEN** the profile displays the updated credit and overdue receivables, updates the subtitle to `"Dados de 11/12/2026 11:18"`, and shows a confirmation with `11/12/2026 11:18`

#### Scenario: Button is disabled while refreshing

- **WHEN** the user activates "Atualizar do ERP" and `POST /api/v1/customers/C0003/refresh` is still pending
- **THEN** the button is disabled and reads "Atualizando..."

#### Scenario: ERP usage limit preserves previous profile and timestamp

- **WHEN** `/clientes/C0003` shows data from `11/12/2026 10:00` and `POST /api/v1/customers/C0003/refresh` answers `429`
- **THEN** the profile keeps its previous credit, receivables, and `"Dados de 11/12/2026 10:00"`
- **AND** an alert tells the user it could not update now due to the ERP usage limit, referencing `11/12/2026 10:00`

#### Scenario: ERP outage preserves previous profile and timestamp

- **WHEN** `/clientes/C0003` shows data from `11/12/2026 10:00` and `POST /api/v1/customers/C0003/refresh` answers `503` (or fails with a network error)
- **THEN** the profile keeps its previous credit, receivables, and `"Dados de 11/12/2026 10:00"`
- **AND** an alert displays `"Não foi possível atualizar agora. Mostrando dados de 11/12/2026 10:00."`

#### Scenario: Seller loses access when customer moves to another portfolio

- **WHEN** a seller activates "Atualizar do ERP" on `/clientes/C0003` and `POST /api/v1/customers/C0003/refresh` answers `403`
- **THEN** the screen replaces the profile with `"Este registro é de outra carteira."` and a link back to `/clientes`

#### Scenario: Accessible actions at desktop and mobile widths

- **WHEN** the Synchronization screen with "Sincronizar agora" and the customer profile screen with "Atualizar do ERP" are rendered at desktop width and `390 px` width and audited for WCAG 2.1 A and AA
- **THEN** neither screen reports accessibility violations or horizontal overflow
