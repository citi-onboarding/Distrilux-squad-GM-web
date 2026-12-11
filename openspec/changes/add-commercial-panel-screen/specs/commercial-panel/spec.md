## ADDED Requirements

### Requirement: Week of the commercial panel

The Painel do comercial SHALL open on the tab "Semana" for `GERENTE` and `FINANCEIRO`, titled "Painel do comercial". The tab SHALL name the week as "Semana de DD/MM a DD/MM/AAAA" and, for the current week, add "(semana atual, até hoje)". It SHALL show "Faturamento da semana" with the amount invoiced in reais and "Títulos emitidos na semana"; "Semana anterior (DD/MM a DD/MM)" with that amount and the change as "▲" or "▼", the percent with one decimal, and the difference in reais; and "Clientes em atraso" with how many customers are late and a "Ver lista" action that opens the overdue tab. When the previous week has no invoicing, the change SHALL read "Sem faturamento na semana anterior" instead of a percent. The amounts SHALL be the ones `pta-api` answers for the week, the same number as the manager's app (RN-17).

#### Scenario: Current week

- **WHEN** a manager opens `/painel` on Wednesday 2026-12-09 and the API answers 2026-12-07 to 2026-12-09 with R$ 1.125,00 against 2026-11-30 to 2026-12-02 with R$ 1.000,00, and 3 late customers
- **THEN** the page shows "Semana de 07/12 a 09/12/2026", "(semana atual, até hoje)", "Faturamento da semana" with "R$ 1.125,00", "Semana anterior (30/11 a 02/12)" with "R$ 1.000,00" and "▲ 12,5% · R$ 125,00", and "Clientes em atraso" with "3"

#### Scenario: Invoicing fell

- **WHEN** the week has R$ 800,00 and the previous week R$ 1.000,00
- **THEN** the change reads "▼ 20,0% · R$ 200,00"

#### Scenario: No invoicing in the previous week

- **WHEN** the previous week's amount is R$ 0,00
- **THEN** the change reads "Sem faturamento na semana anterior"

#### Scenario: From the count to the list

- **WHEN** the user chooses "Ver lista" on "Clientes em atraso"
- **THEN** the tab "Clientes em atraso" opens

### Requirement: Navigation between weeks

The tab "Semana" SHALL offer "Semana anterior" and "Próxima semana". "Semana anterior" SHALL show the week that starts seven days earlier, compared whole with the week before it; "Próxima semana" SHALL show the following week and MUST be disabled on the current week. The week shown SHALL be kept in the address as `semana=AAAA-MM-DD`, its Monday, so it survives a reload and the back button; the current week SHALL carry no `semana`. A `semana` in the address that is not a Monday or is after the current week's Monday SHALL show the current week.

#### Scenario: Going back one week

- **WHEN** a manager on the current week of 2026-12-07 chooses "Semana anterior"
- **THEN** the address carries `semana=2026-11-30`, the page asks the API for that week and shows "Semana de 30/11 a 06/12/2026" without "(semana atual, até hoje)", and "Próxima semana" is enabled

#### Scenario: Back to the current week

- **WHEN** on the week of 2026-11-30 the manager chooses "Próxima semana" and the current week starts on 2026-12-07
- **THEN** the address carries no `semana` and the current week is shown

#### Scenario: No week after the current one

- **WHEN** the current week is shown
- **THEN** "Próxima semana" is disabled

#### Scenario: Week typed in the address

- **WHEN** a manager opens `/painel?semana=2026-12-02`, a Wednesday
- **THEN** the current week is shown

### Requirement: Invoicing per seller and per state

The tab "Semana" SHALL show the tables "Por vendedor" (columns Vendedor, Semana, Semana anterior) and "Por estado" (columns Estado, Semana, Semana anterior), in the order the API answers. A row without a seller or a state SHALL read "Sem cadastro sincronizado". When neither week has invoicing, each table SHALL read "Nenhum faturamento nesta semana nem na anterior.".

#### Scenario: Two sellers and two states

- **WHEN** the API answers Ana Lúcia with R$ 1.500,00 and R$ 0,00, and Bruno with R$ 0,00 and R$ 700,00; and PE with R$ 1.000,00 and R$ 700,00, and PB with R$ 500,00 and R$ 0,00
- **THEN** "Por vendedor" lists Ana Lúcia then Bruno with those amounts, and "Por estado" lists PE then PB with those amounts

#### Scenario: Customer without a synchronized record

- **WHEN** a row of the API has no seller
- **THEN** it reads "Sem cadastro sincronizado"

#### Scenario: Week without invoicing

- **WHEN** both weeks have no invoicing
- **THEN** both tables read "Nenhum faturamento nesta semana nem na anterior."

### Requirement: Overdue customers list

The tab "Clientes em atraso" SHALL show how many customers are late as "N clientes com títulos vencidos" ("1 cliente com títulos vencidos" for one) and "Total vencido" with the sum in reais, a "Carteira" filter with "Todas as carteiras" and each portfolio the API answers, and a table with the columns Cliente (legal name and code), Vendedor, Valor vencido, and Maior atraso ("N dias", "1 dia"), in the order the API answers. Each customer's name SHALL link to the customer's profile (`/clientes/<code>`); a customer without a synchronized record SHALL read "Cliente sem cadastro sincronizado" with its code and no link. The tab and the portfolio SHALL be kept in the address (`aba=atrasos`, `carteira=<seller>`). When the list is empty, the tab SHALL read "Nenhum cliente com títulos vencidos.".

#### Scenario: Late customers

- **WHEN** a finance user opens the tab and the API answers Elétrica Fictícia Um (C0001, Bruno) with R$ 1.600,00 and 30 days, and a customer C0050 without a record with R$ 200,00 and 1 day, for a total of R$ 1.800,00
- **THEN** the tab shows "2 clientes com títulos vencidos", "Total vencido" with "R$ 1.800,00", the first row with a link "Elétrica Fictícia Um" to `/clientes/C0001`, "Bruno", "R$ 1.600,00", and "30 dias", and the second row "Cliente sem cadastro sincronizado", "C0050", and "1 dia" without a link

#### Scenario: Filtering by portfolio

- **WHEN** the user picks "Bruno" in "Carteira"
- **THEN** the address carries `carteira=Bruno`, the page asks the API for that portfolio and shows its answer, and "Todas as carteiras" returns to every customer

#### Scenario: Nobody late

- **WHEN** the API answers no customer
- **THEN** the tab reads "Nenhum cliente com títulos vencidos."

### Requirement: Time, loading, and failure of the panel

The Painel do comercial SHALL show "Atualizado com a sincronização de DD/MM/AAAA às HH:MM" with the time of the data in America/Recife, or "Ainda sem sincronização com o ERP" when there is none. While a tab loads, it SHALL show a loading state; when a request fails, it SHALL say "Não foi possível carregar o painel." with "Tentar novamente", which asks again. The outdated-data warning of customers and receivables SHALL apply to the panel.

#### Scenario: Time of the data

- **WHEN** the API answers `2026-12-09T13:00:00.000Z` as the time of the data
- **THEN** the page shows "Atualizado com a sincronização de 09/12/2026 às 10:00"

#### Scenario: Failure and retry

- **WHEN** the week request fails and the user chooses "Tentar novamente" after the API recovers
- **THEN** the page shows "Não foi possível carregar o painel." and then the week

#### Scenario: Outdated receivables

- **WHEN** a manager opens `/painel` while receivables are stale
- **THEN** the page shows the outdated-data warning for títulos

#### Scenario: Phone and accessibility

- **WHEN** both tabs are opened on a `390 px` wide viewport and scanned by an automated WCAG 2.1 A and AA audit
- **THEN** they have no horizontal overflow and zero accessibility violations
