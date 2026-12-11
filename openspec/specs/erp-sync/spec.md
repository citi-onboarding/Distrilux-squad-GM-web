# erp-sync Specification

## Purpose

Show how fresh the ERP data is on every signed-in screen, warn when a screen's data may be outdated or the ERP is down, and give the administrator today's synchronization runs.

## Requirements

### Requirement: Synchronization indicator in the top bar

Every signed-in portal screen SHALL show the ERP synchronization state in its top bar, read from the synchronization status when a screen opens and again when the user returns to the browser tab, at most once a minute. The status MUST NOT be requested on a timer, because every authenticated request extends the session and a timer would keep an idle session alive (`pta-api` ADR-0001, decision 2). Times SHALL be shown as `HH:MM` in America/Recife time. The indicator MUST show "Sincronizado com o ERP às HH:MM", with the oldest of the last successful synchronizations, when the ERP is available. It MUST show "ERP fora do ar · dados das HH:MM", together with the notice that the user is seeing the last synchronized data, when the status says the ERP is unavailable. Before any successful synchronization of every resource, it MUST show "Aguardando a primeira sincronização com o ERP". When the status cannot be loaded, the indicator MUST NOT be shown, so no time that may be wrong is displayed.

#### Scenario: Synchronized

- **WHEN** a signed-in user opens a portal screen and the oldest last successful synchronization was at 14:50 UTC
- **THEN** the top bar shows "Sincronizado com o ERP às 11:50"

#### Scenario: ERP down

- **WHEN** the status says the ERP is unavailable and the oldest last successful synchronization was at 12:00 UTC
- **THEN** the top bar shows "ERP fora do ar · dados das 09:00" and the notice that the user is seeing the last synchronized data

#### Scenario: Never synchronized

- **WHEN** a resource has never been synchronized
- **THEN** the top bar shows "Aguardando a primeira sincronização com o ERP"

#### Scenario: Idle screen does not keep the session alive

- **WHEN** a signed-in user leaves a screen open without opening another screen or returning to the tab
- **THEN** the portal makes no further status request

#### Scenario: Status refreshed when the user returns

- **WHEN** the user returns to the browser tab more than one minute after the last status request
- **THEN** the portal requests the status again and updates the top bar

#### Scenario: Status unavailable

- **WHEN** the synchronization status request fails
- **THEN** the top bar shows no synchronization indicator and the screen still works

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

### Requirement: Today's synchronization runs for the administrator

The Synchronization screen SHALL list the runs that started today, most recent first, read when the screen opens and again when the user returns to the browser tab, at most once a minute and never on a timer. Each run MUST show its start time (`HH:MM` in America/Recife time), its duration in seconds, and its result as "Sucesso", "Parcial", or "Falhou". For customers, products, and receivables, each run MUST show the mode ("Completa", "Incremental", or "—"), the records read, changed, and rejected, and the error in Portuguese: "ERP fora do ar" (`unavailable`), "Limite de uso do ERP" (`rate-limited`), "Chave do ERP recusada" (`authentication`), "Chave do ERP não configurada" (`not-configured`), "Pedido recusado pelo ERP" (`rejected`), "Resposta inválida do ERP" (`invalid-response`), "Falha no banco do portal" (`storage`, when the portal database could not be read or written), or "Erro desconhecido" for any other value. With no run today, the screen MUST say "Nenhuma sincronização hoje.", and when the runs cannot be loaded it MUST say "Não foi possível carregar as sincronizações." The screen SHALL be reachable by administrators (`ADMINISTRADOR`) and commercial managers (`GERENTE`) only.

#### Scenario: Runs listed

- **WHEN** an administrator opens Sincronização com o ERP and runs started at 14:45 and 14:30 UTC today
- **THEN** the screen lists the run of 11:45 before the run of 11:30, each with its result and its three resources

#### Scenario: Manager views today's runs

- **WHEN** a commercial manager (`GERENTE`) opens Sincronização com o ERP and runs started today
- **THEN** the screen requests and lists today's runs in the same format as for an administrator

#### Scenario: Failed resource

- **WHEN** a partial run failed for receivables with the error `unavailable`
- **THEN** the run shows "Parcial" and the receivables entry shows "ERP fora do ar"

#### Scenario: Portal database failure

- **WHEN** a run failed for customers with the error `storage`
- **THEN** the customers entry shows "Falha no banco do portal"

#### Scenario: No run today

- **WHEN** no run started today
- **THEN** the screen says "Nenhuma sincronização hoje."

#### Scenario: Runs unavailable

- **WHEN** the runs request fails
- **THEN** the screen says "Não foi possível carregar as sincronizações."

#### Scenario: Other roles

- **WHEN** a seller (`VENDEDOR`) or finance user (`FINANCEIRO`) opens the Synchronization route
- **THEN** the portal shows that the user has no access to the page and does not request the runs

### Requirement: Manual incremental synchronization trigger on the Synchronization screen

The Synchronization screen SHALL provide a **"Sincronizar agora"** action for authorized users (`ADMINISTRADOR` and `GERENTE`). Activating it SHALL send `POST /api/v1/erp-sync/runs` and disable the control with the label **"Sincronizando..."** while the request is pending, without adding any background polling timer.

When the request succeeds (`200`) with result `success`, the screen SHALL show the updated synchronization time formatted as `HH:MM` in America/Recife time (both in its confirmation message and in the reflected synchronization status) and include the newly completed run in today's list. When the request succeeds (`200`) with result `partial`, the screen SHALL warn the user in Portuguese naming the resources that failed, update the reflected synchronization status time, and include the run in today's list.

When the API rejects the trigger with `409` (a synchronization is already in progress), the screen SHALL inform the user that a synchronization is already running and MUST preserve the previously displayed data time. When the API rejects the trigger with `429` due to the manual cooldown (`type` `"https://distrilux.dev/problems/erp-sync-cooldown"` with `retryAfterAt`), the screen SHALL explain that a manual synchronization was run less than 5 minutes ago and show the retry time formatted as `HH:MM` in America/Recife time, while preserving the previously displayed data time. When the API rejects the trigger with `429` due to the ERP usage limit (`type` `"https://distrilux.dev/problems/erp-rate-limited"`), with `503` (or another error status), or with a network error, the screen SHALL display an alert stating it was not possible to update now and MUST preserve the previously displayed data time, while refreshing today's run list.

#### Scenario: Manual synchronization succeeds and shows the updated time

- **WHEN** an administrator or manager whose last synchronization was at 14:00 UTC (`11:00` Recife) activates "Sincronizar agora" and `POST /api/v1/erp-sync/runs` answers `200` with `result` `success` and updated `oldestSuccessAt` `14:12` UTC (`11:12` Recife)
- **THEN** the screen shows a confirmation stating the data was updated at `11:12`, updates the displayed synchronization status time to `11:12`, and lists the new run

#### Scenario: Trigger control shows busy state while running

- **WHEN** the user activates "Sincronizar agora" and `POST /api/v1/erp-sync/runs` has not settled yet
- **THEN** the button is disabled and reads "Sincronizando..."

#### Scenario: Manual synchronization partially succeeds

- **WHEN** `POST /api/v1/erp-sync/runs` answers `200` with `result` `partial` because `receivables` failed
- **THEN** the screen displays a warning mentioning "títulos" and keeps the run visible in today's list

#### Scenario: Second click within 5 minutes explains when to retry

- **WHEN** the last synchronization was at `11:00` Recife and `POST /api/v1/erp-sync/runs` answers `429` with `type` `"https://distrilux.dev/problems/erp-sync-cooldown"` and `retryAfterAt` `2026-12-11T14:05:00.000Z`
- **THEN** the screen informs the user to try again at `11:05` and keeps the displayed data time at `11:00`

#### Scenario: Trigger while a run is already in progress

- **WHEN** the last synchronization was at `11:00` Recife and `POST /api/v1/erp-sync/runs` answers `409`
- **THEN** the screen informs the user that a synchronization is already in progress and keeps the displayed data time at `11:00`

#### Scenario: ERP usage limit reached during manual synchronization

- **WHEN** the last synchronization was at `11:00` Recife and `POST /api/v1/erp-sync/runs` answers `429` with `type` `"https://distrilux.dev/problems/erp-rate-limited"`
- **THEN** the screen displays an alert explaining that it could not update now due to the ERP usage limit and keeps the displayed data time at `11:00`

#### Scenario: ERP unavailable during manual synchronization

- **WHEN** the last synchronization was at `11:00` Recife and `POST /api/v1/erp-sync/runs` answers `503` (or fails with a network error)
- **THEN** the screen displays an alert stating that it could not update now and keeps the displayed data time at `11:00`
