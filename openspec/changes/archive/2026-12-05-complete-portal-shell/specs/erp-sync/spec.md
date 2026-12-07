## MODIFIED Requirements

### Requirement: Outdated-data warning on each screen

Each portal section SHALL declare the ERP resources it shows: Clientes, Painel do comercial, and Fila do financeiro use customers and receivables; Pedidos uses customers and products; Clientes em risco and Contratos e avisos use customers; Triagem de documentos, Usuários, Carga do histórico, and Sincronização com o ERP use none. When any of a section's resources is stale (never synchronized or last synchronized more than one hour ago), the section MUST show a warning that names those resources in Portuguese (clientes, produtos, títulos) and gives the oldest of their last successful synchronizations as `HH:MM` in America/Recife time, or says that they were never synchronized. A section with no stale resource, or with no resources, MUST NOT show the warning, and the warning MUST NOT be shown when the status cannot be loaded. A section that still shows the "Chega na Sprint 3" state shows no ERP data yet, so it MUST NOT show the warning either.

#### Scenario: Stale resource

- **WHEN** a seller opens Clientes and receivables last synchronized at 12:00 UTC, more than one hour ago, while customers are fresh
- **THEN** the screen warns "Os dados de títulos podem estar desatualizados. Última sincronização às 09:00."

#### Scenario: Several stale resources

- **WHEN** both customers and receivables are stale on Clientes
- **THEN** the warning names "clientes e títulos" with the oldest of their times

#### Scenario: Never synchronized resource

- **WHEN** customers have never been synchronized and a seller opens Pedidos while products are fresh
- **THEN** the screen warns "Os dados de clientes ainda não foram sincronizados com o ERP."

#### Scenario: Fresh data

- **WHEN** every resource of the section was synchronized less than one hour ago
- **THEN** the screen shows no warning

#### Scenario: Section without ERP data

- **WHEN** an administrator opens Usuários while every resource is stale
- **THEN** the screen shows no warning

#### Scenario: Area that arrives in Sprint 3

- **WHEN** a manager opens Painel do comercial, which still shows "Chega na Sprint 3", while customers and receivables are stale
- **THEN** the screen shows no warning
