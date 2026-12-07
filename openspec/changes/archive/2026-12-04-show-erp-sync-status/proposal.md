## Why

Every ERP-backed screen must tell the user how fresh its data is, and that the ERP is down when it is (ADR-002 of `pta-api`, decisions 11 and 12). Today the portal top bar always shows the fixed text "Sincronizado com o ERP às 21:40", no screen warns about outdated data, and the administrator's Synchronization screen is a placeholder. The API part of S2-03 (`GET /api/v1/erp-sync/status` with `lastRun` and `erpUnavailable`, and `GET /api/v1/erp-sync/runs` for administrators) provides the data.

## What Changes

- Replace the fixed top bar text of signed-in screens with the real state, refreshed when a screen opens and when the user returns to the tab, at most once a minute, never on a timer:
  - "Sincronizado com o ERP às HH:MM", with the oldest last successful synchronization in America/Recife time;
  - "ERP fora do ar · dados das HH:MM", with the existing offline notice, when the last run failed for every resource;
  - "Aguardando a primeira sincronização com o ERP" before any successful synchronization;
  - no indicator when the status cannot be loaded.
- Show an outdated-data warning on each portal section whose resources (customers, products, receivables) have not been synchronized for more than one hour.
- Replace the Synchronization placeholder with the list of today's runs, most recent first, with their result and, per resource, the mode, records read, changed, and rejected, and the error in Portuguese.

In scope: the new `erp-sync` feature, the top bar of signed-in screens, the warning on the existing portal sections, the Synchronization screen, and their tests.

Out of scope / non-goals:

- Real customer, order, and dashboard screens (S2-05 to S2-08); they will reuse the warning.
- On-demand synchronization (US-003/US-006) and runs of earlier days.
- The prototype pages without a session, which keep their sample top bar.
- Any change to the API.

## Capabilities

### New Capabilities

- `erp-sync`: how fresh the ERP data is, shown in the top bar and on each screen, and the administrator's view of today's synchronization runs.

### Modified Capabilities

None.

## Impact

- **Business:** users know when the data may be outdated or the ERP is down before acting on it; the administrator can follow the synchronization without server access.
- **Security:** the runs list is reachable only from the administrator's route, already restricted to `ADMINISTRADOR`; the API enforces the same rule. Responses are validated with Zod; nothing secret is shown or stored.
- **API contract:** consumes the existing `GET /api/v1/erp-sync/status` and `GET /api/v1/erp-sync/runs` (S2-03, API) unchanged.
- **Documentation:** change summary in `docs/changes/show-erp-sync-status.md`.
