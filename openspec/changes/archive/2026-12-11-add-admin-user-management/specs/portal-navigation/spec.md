## MODIFIED Requirements

### Requirement: Areas that arrive in Sprint 3 say what comes and when

Every portal area that is in a role menu and still awaiting its Sprint 3 screen SHALL open and show the badge and heading `"Chega na Sprint 3"` with one sentence on what the area will do, so the client sees the whole product. Once an area ships its real screen — including **Usuários** (`/usuarios`, S3-15), which no longer renders the Sprint 3 placeholder — it MUST render its real screen without `"Chega na Sprint 3"` or `"Área provisória"`. Areas showing no ERP data (including **Usuários**) MUST NOT show the outdated-data warning.

#### Scenario: Salesperson opens Clientes em risco

- **WHEN** an authenticated `VENDEDOR` opens `/risco`
- **THEN** the page shows the real **Clientes em risco** screen rather than `"Chega na Sprint 3"`

#### Scenario: Manager opens Clientes em risco and the Painel do comercial

- **WHEN** an authenticated `GERENTE` opens `/risco` and then `/painel`
- **THEN** both routes open inside the manager portal without `"Chega na Sprint 3"`

#### Scenario: Sprint 3 area without the outdated-data warning

- **WHEN** an authenticated `ADMINISTRADOR` opens `/usuarios` while customers and receivables are stale
- **THEN** the page shows the real **Usuários** screen and no outdated-data warning

#### Scenario: Every Sprint 3 area shows its sentence

- **WHEN** an authorized `ADMINISTRADOR` opens `/usuarios` after S3-15 delivery
- **THEN** the page renders the real user management screen and does not display `"Chega na Sprint 3"` or the retired placeholder sentence `"Cadastrar acessos. Nesta sprint, os acessos são criados pela equipe."`

#### Scenario: Areas of this sprint keep the provisional state

- **WHEN** an authenticated `VENDEDOR` or `FINANCEIRO` opens `/pedidos`
- **THEN** the page shows its real screen and does not show `"Chega na Sprint 3"` or `"Área provisória"`

#### Scenario: Sprint 3 area fits the phone and passes the accessibility audit

- **WHEN** `/usuarios` is opened on a `390 px` wide viewport and scanned by an automated WCAG 2.1 A and AA audit
- **THEN** it has no horizontal overflow and zero accessibility violations
