## ADDED Requirements

### Requirement: Resource cables on the Synchronization screen

The Synchronization screen SHALL show a "Linhas do ERP" region with one cable per resource in `GET /api/v1/erp-sync/status`, in the API's order, each naming the resource and stating, in text, its last success time as `HH:MM` in America/Recife time and its state: "Em dia" (not stale), "Desatualizado" (stale), "Nunca sincronizado" (no last success), or "ERP indisponível" for every cable when `erpUnavailable` is true. While a manual synchronization request is pending, every cable SHALL show a running pulse. The cables SHALL be decorative drawings hidden from assistive technologies; the text carries the meaning.

#### Scenario: Cables show each resource

- **WHEN** the status reports customers synchronized at 14:50 UTC, products stale since 13:00 UTC, and receivables never synchronized
- **THEN** the region lists "Clientes" "Em dia" "11:50", "Produtos" "Desatualizado" "10:00", and "Títulos" "Nunca sincronizado"

#### Scenario: ERP unavailable

- **WHEN** the status reports `erpUnavailable` true
- **THEN** every cable states "ERP indisponível"

#### Scenario: Pulse while syncing

- **WHEN** "Sincronizar agora" is pending
- **THEN** every cable shows a running pulse, and none runs before or after

### Requirement: Cooldown ring on the manual trigger

When `POST /api/v1/erp-sync/runs` answers `429` with a `retryAfterAt`, "Sincronizar agora" SHALL stay disabled until that instant, show a ring that empties as the instant approaches (by `stroke-dashoffset`, at most once per second), and say "Liberado às HH:MM" in America/Recife time; at that instant the button SHALL enable itself.

#### Scenario: Disabled until the retry time

- **WHEN** the API answers `429` cooldown with `retryAfterAt` five minutes ahead
- **THEN** the button is disabled with "Liberado às HH:MM" and a ring, and after five minutes it is enabled again without the ring

#### Scenario: No ring without a retry time

- **WHEN** the API answers `429` usage limit without `retryAfterAt`
- **THEN** the button stays enabled and no ring shows
