## ADDED Requirements

### Requirement: Monthly evolution of the commercial panel

The Painel do comercial SHALL offer, after "Semana" and "Clientes em atraso", the tab "Evolução mensal", kept in the address as `aba=evolucao`. The tab SHALL say "Faturamento por mês, de janeiro de 2025 até o mês atual." and show a bar chart named "Gráfico do faturamento por mês" with one bar per month the API answers, the spreadsheet history and the ERP told apart with the legend "Histórico das planilhas" and "ERP", and the current month labelled "parcial". It SHALL show the table "Faturamento por mês" with the columns Mês, Histórico das planilhas, ERP, and Total, one row per month in the order the API answers, the month as "mmm/AAAA" ("mar/2025") and the current one as "mmm/AAAA (parcial)", amounts in reais. It SHALL say "Um título que está no histórico e no ERP conta uma vez, pelo ERP.". The amounts SHALL be the ones `pta-api` answers (RN-09, RN-17). The time of the data, the loading state, the failure "Não foi possível carregar o painel." with "Tentar novamente", and the outdated-data warning SHALL be the panel's.

#### Scenario: Manager opens the monthly evolution

- **WHEN** a manager opens the tab "Evolução mensal" and the API answers March 2025 with R$ 1.000,00 of history, November 2026 with R$ 2.600,00 of ERP, and December 2026 with R$ 500,00 of ERP, partial
- **THEN** the address carries `aba=evolucao`, the chart "Gráfico do faturamento por mês" and the legend "Histórico das planilhas" and "ERP" are shown, and the table has the rows "mar/2025" with "R$ 1.000,00", "R$ 0,00", "R$ 1.000,00", "nov/2026" with "R$ 0,00", "R$ 2.600,00", "R$ 2.600,00", and "dez/2026 (parcial)" with "R$ 0,00", "R$ 500,00", "R$ 500,00"

#### Scenario: A month with both sources

- **WHEN** the API answers October 2026 with R$ 300,00 of history and R$ 520,00 of ERP
- **THEN** the row "out/2026" shows "R$ 300,00", "R$ 520,00", and "R$ 820,00"

#### Scenario: Partial month in the chart

- **WHEN** the current month is December 2026
- **THEN** the chart labels its bar "parcial"

#### Scenario: Opening from the address

- **WHEN** a finance user opens `/painel?aba=evolucao`
- **THEN** the tab "Evolução mensal" is selected and only the monthly invoicing is asked

#### Scenario: Failure and retry

- **WHEN** the monthly request fails and the user chooses "Tentar novamente" after the API recovers
- **THEN** the tab first reads "Não foi possível carregar o painel." and then shows the table

#### Scenario: Monthly tab fits the phone and passes the accessibility audit

- **WHEN** the tab is opened on a `390 px` wide viewport and scanned by an automated WCAG 2.1 A and AA audit
- **THEN** the page has no horizontal overflow and zero accessibility violations
