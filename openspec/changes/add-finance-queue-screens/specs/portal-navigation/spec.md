## MODIFIED Requirements

### Requirement: Areas that arrive in Sprint 3 say what comes and when

Every portal area that is in a role menu but only arrives in Sprint 3 SHALL open and show the badge and heading `"Chega na Sprint 3"` with one sentence on what the area will do, so the client sees the whole product. The areas and sentences are: Usuários, "Cadastrar acessos. Nesta sprint, os acessos são criados pela equipe."; Carga do histórico, "Os dados do histórico já entram no banco; a tela do relatório vem depois.". These areas show no ERP data yet, so they MUST NOT show the outdated-data warning. Areas that arrive in Sprint 2 (Clientes and Pedidos) MUST NOT show `"Chega na Sprint 3"`: they show the `"Área provisória"` state until their screens arrive (S2-07, S2-08, S2-11), and Sincronização com o ERP MUST keep its real screen.

#### Scenario: Salesperson opens Triagem de documentos

- **WHEN** an authenticated `VENDEDOR` opens `/importar`
- **THEN** the page shows Triagem de documentos without `"Chega na Sprint 3"`

#### Scenario: Salesperson opens Clientes em risco

- **WHEN** an authenticated `VENDEDOR` opens `/risco`
- **THEN** the page shows Clientes em risco of their portfolio without `"Chega na Sprint 3"`

#### Scenario: Manager opens Clientes em risco and the Painel do comercial

- **WHEN** an authenticated `GERENTE` opens `/risco` and then `/painel`
- **THEN** `/risco` shows Clientes em risco of every portfolio and `/painel` shows the Painel do comercial, both without `"Chega na Sprint 3"`

#### Scenario: Manager opens Contratos e avisos

- **WHEN** an authenticated `GERENTE` opens `/contratos`
- **THEN** the page shows Contratos e avisos without `"Chega na Sprint 3"`

#### Scenario: Finance opens the Fila do financeiro

- **WHEN** an authenticated `FINANCEIRO` opens `/fila`
- **THEN** the page shows the Fila do financeiro without `"Chega na Sprint 3"`

#### Scenario: Sprint 3 area without the outdated-data warning

- **WHEN** an authenticated `ADMINISTRADOR` opens `/usuarios` while customers are stale
- **THEN** the page shows `"Chega na Sprint 3"` and no outdated-data warning

#### Scenario: Every Sprint 3 area shows its sentence

- **WHEN** an authorized user opens `/usuarios` or `/carga`
- **THEN** each page shows `"Chega na Sprint 3"` with the sentence of that area

#### Scenario: Areas of this sprint keep the provisional state

- **WHEN** an authenticated `VENDEDOR` or `FINANCEIRO` opens `/pedidos` before its screen arrives
- **THEN** the page shows `"Área provisória"` and does not show `"Chega na Sprint 3"`

#### Scenario: Sprint 3 area fits the phone and passes the accessibility audit

- **WHEN** a Sprint 3 area is opened on a `390 px` wide viewport and scanned by an automated WCAG 2.1 A and AA audit
- **THEN** it has no horizontal overflow and zero accessibility violations
