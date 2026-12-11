## Why

Users need to trigger an immediate incremental ERP synchronization from the Synchronization screen ("Sincronizar agora", requested on 2026-12-04) and update a single customer's data and receivables right from their profile ("Atualizar do ERP", US-003) without waiting for the periodic sync. When a manual run is throttled, already executing, or hits an ERP outage/usage limit, the interface must clearly tell the user what happened — including when to retry after the interim 5-minute cooldown — and preserve the timestamp of the previously synchronized data.

## What Changes

- **Synchronization screen (`src/features/erp-sync`, `src/app/routes/sync-runs-section.tsx`)**:
  - Add a **"Sincronizar agora"** button that sends `POST /api/v1/erp-sync/runs` using the injected `ApiClient` and validates the response with Zod.
  - Disable the button and show a Brazilian Portuguese progress label while the manual run request is in flight.
  - On `200 OK` with result `success`, update the cached synchronization status, prepend/refresh today's synchronization runs, display a confirmation notice with the updated timestamp (`HH:MM` in `America/Recife`), and keep the top bar synchronized.
  - On `200 OK` with result `partial`, update cached status and today's runs, display a warning notice naming the resources that failed and showing the current timestamp.
  - On HTTP `409` (a synchronization is already executing), display a clear informational/warning message stating a synchronization is already in progress without changing the displayed data timestamp.
  - On HTTP `429` due to the interim 5-minute manual cooldown (`type: "https://distrilux.dev/problems/erp-sync-cooldown"` with `retryAfterAt`), parse `retryAfterAt` with `parseAbsolute`, show a clear message explaining that a manual synchronization ran less than 5 minutes ago and telling the user the time (`HH:MM` in `America/Recife`) when they can try again, and keep the previous timestamp unchanged.
  - On HTTP `429` from the ERP usage limit (`type: "https://distrilux.dev/problems/erp-rate-limited"`), HTTP `503` (ERP unavailable), or network error, display an alert stating the data could not be updated right now, keep the previously displayed synchronization timestamp unchanged, and refresh today's run list so a newly recorded failed run appears when available.
  - Keep the existing no-idle-polling policy unchanged (ADR-0001).
- **Manager navigation (`src/features/auth/types/auth.ts`)**:
  - Allow `GERENTE` alongside `ADMINISTRADOR` to access `/sync` and include `"Sincronização com o ERP"` (`/sync`) in the manager navigation menu (desktop sidebar and 390 px mobile selector), matching the API role update on `GET /api/v1/erp-sync/runs` and `POST /api/v1/erp-sync/runs`.
- **Customer profile screen (`src/features/customers`, `src/app/routes/customer-profile-page.tsx`)**:
  - Add an **"Atualizar do ERP"** button in the customer profile header actions that sends `POST /api/v1/customers/{code}/refresh` (with URL-encoded `code`) and validates the returned `CustomerProfile` with Zod.
  - Disable the button with a clear loading label while the refresh is running.
  - On `200 OK`, write the refreshed profile into the customer profile query cache (immediately updating identification, status, credit breakdown, overdue receivables, and `"Dados de dd/mm/aaaa HH:MM"` in `America/Recife`), invalidate customer list queries so navigating back reflects updated data, and show a brief confirmation message with the refreshed timestamp.
  - On HTTP `403` (customer reassigned to another seller's portfolio in the ERP during refresh), invalidate the cached profile and display `"Este registro é de outra carteira."` without continuing to display stale profile data from another portfolio.
  - On HTTP `429` (ERP usage limit), HTTP `503` (ERP unavailable), HTTP `404`, or network error, keep the currently rendered customer profile and its previous `dataAsOf` timestamp completely intact and display an alert stating it was not possible to update now alongside the time of the data still being shown (`"Não foi possível atualizar agora. Mostrando dados de dd/mm/aaaa HH:MM."`, or explaining the ERP hit its usage limit on `429`, or stating the data has never been synchronized when `dataAsOf` is `null`).
- Update unit, integration (MSW), and Playwright + axe accessibility tests covering success, `429` cooldown, ERP `429` limit, `409` conflict, `503`/outage, manager access to `/sync`, and responsive `390 px` rendering.

### In scope

- "Sincronizar agora" trigger, loading state, success/partial/conflict/cooldown/outage feedback, and cache refresh on `/sync`.
- Adding `/sync` ("Sincronização com o ERP") to `GERENTE`'s role permissions and navigation menu.
- "Atualizar do ERP" trigger, loading state, refreshed profile display with timestamp, post-refresh `403` handling, and outage/rate-limit failure message preserving previous timestamp on `/clientes/:code`.
- Zod validation of `POST /api/v1/erp-sync/runs` and `POST /api/v1/customers/{code}/refresh` responses plus Problem Details cooldown parsing.
- Automated Vitest + Testing Library + MSW tests and Playwright + axe end-to-end checks.

### Out of scope / Non-goals

- Adding any background polling timer or live progress bar for ERP synchronizations.
- Allowing `VENDEDOR` or `FINANCEIRO` to access `/sync`, or `ADMINISTRADOR` to access `/clientes/:code`.
- Changing the static `/prototype/customer-profile` design-system showcase page.
- Adding a manual full reconciliation button or exposing new fields on `GET /api/v1/erp-sync/runs`.
- Backend changes (delivered in a cross-linked PR in `Distrilux-squad-GM-api`).

## Capabilities

### New Capabilities

_(none)_

### Modified Capabilities

- `erp-sync`: Add the manual incremental synchronization trigger ("Sincronizar agora") and outcome feedback (updated timestamp, `429` cooldown retry time, `409` in-progress notice, ERP `429`/`503` failure preserving prior timestamp) on `/sync`, and authorize `GERENTE` alongside `ADMINISTRADOR` to view today's runs.
- `customers`: Add the on-demand "Atualizar do ERP" action on `/clientes/:code` with refreshed timestamp display on success, `403` portfolio-reassignment handling, and preserved previous timestamp on ERP `429`/outage failure.
- `portal-navigation`: Add `"Sincronização com o ERP"` (`/sync`) to `GERENTE`'s navigation menu and grant `GERENTE` access to `/sync` alongside `ADMINISTRADOR`.

## Impact

- **Business**: Administrators and commercial managers can run incremental ERP updates on demand with clear feedback on cooldowns and outages, while sales, management, and finance can refresh an individual customer's standing and overdue receivables immediately inside the profile without losing visibility when the ERP is degraded.
- **Security**: Keeps all API calls relative and routed strictly through `pta-api` (no ERP URLs or secrets in the browser). Server remains authoritative for authorization (`403` on `/sync` and on post-refresh portfolio reassignment for sellers). No sensitive details or raw stack traces are surfaced in the UI.
- **API contract**: Depends on the companion `Distrilux-squad-GM-api` change adding `POST /api/v1/erp-sync/runs` (returning `{ run, status }` on `200`, Problem Details with `type: "https://distrilux.dev/problems/erp-sync-cooldown"` and `retryAfterAt` on cooldown `429`, `409` when already running, `type: "https://distrilux.dev/problems/erp-rate-limited"` on ERP `429`, and `503` on ERP unavailability), expanding `GET /api/v1/erp-sync/runs` to include `GERENTE`, and adding `POST /api/v1/customers/{code}/refresh` (returning `CustomerProfile` on `200`, `403` on portfolio reassignment, `404` when absent, `429` on ERP limit, and `503` on ERP unavailability). Deploy the API PR before merging/deploying this Web PR so the new routes and manager permission on `GET /api/v1/erp-sync/runs` are already live.
