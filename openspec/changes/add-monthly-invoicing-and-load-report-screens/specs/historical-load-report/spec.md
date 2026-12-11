## ADDED Requirements

### Requirement: Report of the latest historical load

The page Carga do histórico (`/carga`) SHALL show, for `ADMINISTRADOR`, the latest load the API answers (US-012, RN-16): "Última carga em DD/MM/AAAA às HH:MM" with its start in America/Recife, and one section per file in the order the API answers, titled with the file name, with the indicators "Lidas", "Carregadas" (with "N com correção"), "Descartadas", and "Pendentes" in pt-BR numbers. Each file SHALL show the table "Correções e descartes por tipo de problema" with the columns Problema, Tipo, and Linhas in the order the API answers, the problem as a Portuguese label of its rule ("Outro problema (<code>)" for an unknown rule) and the kind as "Corrigida", "Descartada", or "Pendente"; or "Nenhuma correção nem descarte." when there is none. Each file SHALL list its "Pendências", each one closed as "Linha N: <label of its first reason>" and, when opened, showing "Linha original" with each column and its value ("(vazio)" when empty) and the label of each reason; or "Nenhuma pendência." when there is none. A failed load SHALL add "A última carga falhou. Os números podem estar incompletos.". Before the first load the page SHALL say "A carga do histórico ainda não rodou.". While loading it SHALL show a loading state; a failure SHALL say "Não foi possível carregar a carga do histórico." with "Tentar novamente". The page shows no ERP data, so it MUST NOT show the outdated-data warning.

#### Scenario: Administrator opens the report

- **WHEN** an administrator opens `/carga` and the latest load started on 2026-12-09 at 10:00 UTC, and `Clientes - Comercial.xlsx` read 139 rows, loaded 120, corrected 126, discarded 16, and left 3 pending
- **THEN** the page shows "Última carga em 09/12/2026 às 07:00" and a section "Clientes - Comercial.xlsx" with "Lidas" 139, "Carregadas" 120 with "126 com correção", "Descartadas" 16, and "Pendentes" 3

#### Scenario: Large counts

- **WHEN** a file read 15.359 rows
- **THEN** "Lidas" reads "15.359"

#### Scenario: Problems in Portuguese

- **WHEN** the orders file answers `seller-alias` corrected in 15.354 rows and `duplicate-item` discarded in 30 rows
- **THEN** its table shows "Vendedor por apelido ou outra grafia", "Corrigida", "15.354" and "Item lançado em dobro", "Descartada", "30"

#### Scenario: Unknown rule

- **WHEN** a problem has the rule `new-rule`
- **THEN** it reads "Outro problema (new-rule)"

#### Scenario: Pending row opened

- **WHEN** `titulos.csv` has row 7 pending under `receivable-erp-reconciliation` with the original values `numero` "899104" and `valor` empty, and the administrator opens it
- **THEN** it reads "Linha 7: Título de out/2026 em diante ainda não está no ERP" and shows "Linha original" with "numero" "899104" and "valor" "(vazio)"

#### Scenario: File without problems or pending rows

- **WHEN** a file has no problems and no pending rows
- **THEN** it reads "Nenhuma correção nem descarte." and "Nenhuma pendência."

#### Scenario: Failed load

- **WHEN** the latest load has the result `failed`
- **THEN** the page also reads "A última carga falhou. Os números podem estar incompletos."

#### Scenario: Load never ran

- **WHEN** the API answers `run: null`
- **THEN** the page reads "A carga do histórico ainda não rodou."

#### Scenario: Failure and retry

- **WHEN** the request fails and the administrator chooses "Tentar novamente" after the API recovers
- **THEN** the page first reads "Não foi possível carregar a carga do histórico." and then shows the report

#### Scenario: Report fits the phone and passes the accessibility audit

- **WHEN** `/carga` is opened on a `390 px` wide viewport, with a pending row opened, and scanned by an automated WCAG 2.1 A and AA audit
- **THEN** it has no horizontal overflow and zero accessibility violations
