---
change_id: add-manual-erp-sync-and-customer-refresh
date: 2026-12-11
status: in-progress
owners: [Squad GM]
tags: [erp-sync, customers, navigation, web, us-003]
related_adrs: []
openspec_change: openspec/changes/archive/2026-12-11-add-manual-erp-sync-and-customer-refresh/
---

# Manual ERP synchronization trigger and on-demand customer refresh (US-003, web)

## Objective

Let administrators and commercial managers trigger an immediate incremental ERP synchronization from the Synchronization screen (`/sync`) with clear cooldown, concurrency, and failure feedback, and let authorized portal roles refresh a single customer profile and its receivables on demand from `/clientes/:code` (US-003) without losing prior timestamps or figures on ERP failure.

## Change made

- Extended `ROLE_NAVIGATION_ITEMS.GERENTE` (adding `"Sincronização com o ERP"` at `/sync` as the seventh menu item) and `PORTAL_ROUTE_PERMISSIONS["/sync"]` (`["ADMINISTRADOR", "GERENTE"]`) in `src/features/auth/types/auth.ts`.
- Extracted `erpSyncRunSchema` and added strict Zod response validation (`triggerErpSyncResponseSchema`), RFC 9457 Problem Details parsing (`triggerErpSyncProblemSchema`), and shared problem URI constants (`COOLDOWN_PROBLEM_TYPE`, `ERP_RATE_LIMIT_PROBLEM_TYPE`) in `src/features/erp-sync/api/erp-sync-schemas.ts`.
- Added `triggerManualErpSync` (`POST /api/v1/erp-sync/runs`) in `src/features/erp-sync/api/erp-sync-api.ts` and `useTriggerManualErpSyncMutation` in `src/features/erp-sync/api/erp-sync-queries.ts` (updating cached `status`, prepending and invalidating today's `runs` on `200`, invalidating `runs` on non-`409`/non-cooldown failures including network errors while preserving the cached `status` timestamp, and introducing no polling timer per ADR-0001).
- Added pure Portuguese outcome feedback formatting in `src/features/erp-sync/lib/format-manual-sync.ts` reusing `formatRecifeTime` (backed by `parseAbsolute` in `America/Recife`) and `joinResourceNames`.
- Updated `src/app/routes/sync-runs-section.tsx` to surface the latest completed synchronization timestamp in the header subtitle, place the `"Sincronizar agora"` / `"Sincronizando..."` primary `Button` in `PageHeader.actions`, and display outcome `Banner` feedback.
- Added `refreshCustomerProfile` (`POST /api/v1/customers/:code/refresh` with URL-encoded `code`, validated with `customerProfileSchema`) in `src/features/customers/api/customers-api.ts` and `useRefreshCustomerProfileMutation` (plus `customerQueryKeys.lists()`) in `src/features/customers/api/customers-queries.ts` (updating the cached profile and invalidating customer lists on `200`, removing the cached profile and invalidating lists on `403`, and leaving cached data untouched on other errors).
- Added `src/features/customers/lib/format-customer-refresh.ts` reusing `formatDataAsOf` (`America/Recife`), optional `refreshAction` and `refreshFeedback` slots (wrapping cleanly at `390 px`) in `src/features/customers/components/customer-profile-view.tsx`, and code-scoped feedback and `reassignedCode` handling in `src/app/routes/customer-profile-page.tsx`.
- Added/updated unit and MSW integration tests in `src/app/erp-sync-status.test.tsx`, `src/app/router.test.tsx`, `src/app/customer-profile-screen.test.tsx`, and `src/features/auth/__tests__/auth-api.test.ts`, plus Playwright + axe specs in `e2e/erp-sync.spec.ts` and `e2e/customers.spec.ts`.

## Resulting behavior

- `GERENTE` sees `"Sincronização com o ERP"` (`/sync`) as the seventh navigation item and can load today's runs and trigger manual runs alongside `ADMINISTRADOR`. `VENDEDOR` and `FINANCEIRO` continue to see `"Você não tem acesso a esta página"` without issuing `GET /api/v1/erp-sync/runs`.
- Activating `"Sincronizar agora"` disables the button with `"Sincronizando..."` while pending. On `200` `success`, the screen confirms `"Sincronização concluída. Dados atualizados às HH:MM."`, updates the synchronization status time (subtitle and shell indicator), and shows the new run. On `200` `partial`, it renders a warning naming the failed resources and lists the run.
- On `409`, the screen warns that a synchronization is already in progress without changing the displayed timestamp. On `429` cooldown (`https://distrilux.dev/problems/erp-sync-cooldown` with `retryAfterAt`), it warns that a manual run started less than 5 minutes ago and states the retry hour (`HH:MM` in `America/Recife`), preserving the displayed timestamp.
- On `429` ERP usage limit (`https://distrilux.dev/problems/erp-rate-limited`), `503`, or network failure, the screen displays an alert explaining it could not update now while keeping the previous displayed timestamp and refreshing today's run list.
- On `/clientes/:code`, `VENDEDOR`, `GERENTE`, and `FINANCEIRO` see `"Atualizar do ERP"` (disabled as `"Atualizando..."` while pending). On `200`, customer fields, credit breakdown, overdue receivables, and `"Dados de dd/mm/aaaa HH:MM"` update immediately, a confirmation banner shows the timestamp, and cached customer search lists are invalidated.
- On `403` during customer refresh (portfolio reassignment in the ERP), the cached profile is removed and replaced with `"Este registro é de outra carteira."` and a link back to `/clientes`.
- On `429`, `503`, `404`, other error statuses, or network errors during customer refresh, previously shown profile data, receivables, and `dataAsOf` stay unchanged, and an alert reports the failure referencing the preserved `dataAsOf` (or stating data has not yet been synchronized when `null`).

## Impact

- **Companion API dependency & deploy order:** Requires the companion `pta-api` change (`add-manual-erp-sync-and-customer-refresh`) providing `POST /api/v1/erp-sync/runs`, `POST /api/v1/customers/{code}/refresh`, and `GERENTE` access to `GET /api/v1/erp-sync/runs`. Merge and deploy `pta-api` before `pta-web`.
- **Sessions & polling:** No background polling timer is added, keeping the sliding 8-hour session policy intact.
- **No database or environment variable changes** in `pta-web`.
- **Risk (external dependency):** The final DistriLux ERP daily API key quota has not yet been confirmed in writing by IT (Henrique informally mentioned "10 to 12/day"); the 5-minute manual cooldown is enforced server-side as an interim safeguard.

## Validations executed

Run on branch `feat/manual-erp-sync-web` on 2026-12-11:

- **Red:** `pnpm exec vitest run src/app/erp-sync-status.test.tsx src/app/router.test.tsx src/app/customer-profile-screen.test.tsx` → exit `1` (`Test Files 3 failed (3) | Tests 16 failed | 58 passed (74)`, `8.73s`).
- **Green:** same 3 Vitest files → exit `0` (`Test Files 3 passed (3) | Tests 74 passed (74)`, `6.02s`).
- **Refactor:** Prettier on touched files + same 3 Vitest files → exit `0` (`Test Files 3 passed (3) | Tests 74 passed (74)`, `6.85s`).
- **Review follow-up (`runs` invalidation on network outage + `429` step in `e2e/customers.spec.ts`):**
  - **Red:** `pnpm exec vitest run src/app/erp-sync-status.test.tsx` → exit `1` (`1 failed | 18 passed (19)`, `5.28s`).
  - **Green:** updated `shouldRefreshRunsAfterFailure` in `src/features/erp-sync/api/erp-sync-queries.ts` to return `true` for non-`ApiError` rejections; added `{ exact: true }` locators and a `429` rate-limit assertion to `e2e/customers.spec.ts`; reran targeted Vitest file → exit `0` (`19 passed (19)`, `4.17s`).
- `pnpm format:check` (post review fix) → passed (`All matched files use Prettier code style!`).
- `pnpm typecheck` (post review fix) → passed (`tsc --noEmit`, exit `0`, `11s`).
- `pnpm lint` (post review fix) → passed (`eslint .`, exit `0`, `12s`).
- `pnpm verify` (CI 4-CPU runner parity: `CI=true OPENSPEC_TELEMETRY=0 taskset -c 0-3 pnpm verify`, post review fix) → exit `0` (`1m23s`): `tsc --noEmit`, `eslint .`, `vitest run` (`Test Files 56 passed (56) | Tests 618 passed (618)`, `61.29s`), `spec:validate` (`Totals: 16 passed, 0 failed (16 items)`), and `skills:check` (`7 skills citi-*`, `6 skills openspec-*`). _(Unbounded 16-thread local runs hit intermittent jsdom CPU-contention timeouts on unrelated tests `draft-order-screen.test.tsx:576` and `router.test.tsx:134`.)_
- `pnpm test:coverage --maxWorkers=4` (post review fix) → exit `0` (`Test Files 56 passed (56) | Tests 618 passed (618)`, `81.72s`; coverage `97.14% Stmts | 90.7% Branch | 97.7% Funcs | 97.44% Lines`).
- `pnpm spec:validate` (`openspec validate --all --strict --no-interactive`) → exit `0` (`Totals: 16 passed, 0 failed (16 items)`).
- `pnpm skills:check` → exit `0` (`7 skills citi-*`, `6 skills openspec-*`).
- `pnpm test:datetime-timezones` → exit `0` (`Test Files 1 passed (1) | Tests 7 passed (7)` in both timezones).
- `pnpm build` (post review fix) → exit `0` (`tsc --noEmit && vite build`, `✓ built in 931ms`).
- `pnpm test:e2e` → **blocked by host environment** (exit `1`): Chromium headless shell could not start because `libnspr4.so` is missing on the local Linux host (`error while loading shared libraries: libnspr4.so: cannot open shared object file: No such file or directory`); only the non-browser static asset health check passed (`1 passed`, `38` failed at browser launch). Must run in CI or after installing Playwright Chromium system dependencies.

## Related artifacts

- Proposal: [`openspec/changes/archive/2026-12-11-add-manual-erp-sync-and-customer-refresh/proposal.md`](../../openspec/changes/archive/2026-12-11-add-manual-erp-sync-and-customer-refresh/proposal.md)
- Main specifications (synced):
  - [`openspec/specs/erp-sync/spec.md`](../../openspec/specs/erp-sync/spec.md)
  - [`openspec/specs/customers/spec.md`](../../openspec/specs/customers/spec.md)
  - [`openspec/specs/portal-navigation/spec.md`](../../openspec/specs/portal-navigation/spec.md)
- Design: [`openspec/changes/archive/2026-12-11-add-manual-erp-sync-and-customer-refresh/design.md`](../../openspec/changes/archive/2026-12-11-add-manual-erp-sync-and-customer-refresh/design.md)
- Tasks: [`openspec/changes/archive/2026-12-11-add-manual-erp-sync-and-customer-refresh/tasks.md`](../../openspec/changes/archive/2026-12-11-add-manual-erp-sync-and-customer-refresh/tasks.md)
- ADR: **Not applicable** — evaluated against [`docs/adr/README.md`](../adr/README.md). This change reuses existing API-client, TanStack Query (no background polling), Zod strict-object validation, `America/Recife` datetime formatting (`parseAbsolute`), and design-system patterns without introducing a new dependency, infrastructure provider, or web architectural boundary. Cross-project ERP gateway and rate-limiting rules remain governed by `pta-api` ADR-0002 (proposed) and ADR-0003 (accepted).
- Companion repository change: `Distrilux-squad-GM-api` `openspec/changes/add-manual-erp-sync-and-customer-refresh/` (`docs/changes/add-manual-erp-sync-and-customer-refresh.md`).

## Usage

1. Sign in as `ADMINISTRADOR` or `GERENTE`, open **Sincronização com o ERP** (`/sync`), and click **Sincronizar agora**.
2. Sign in as `VENDEDOR`, `GERENTE`, or `FINANCEIRO`, open any authorized customer profile (`/clientes/:code`), and click **Atualizar do ERP**.

## Implementation notes

- `shouldRefreshRunsAfterFailure` preserves the cached run list without an unnecessary refetch on `409` conflicts and `429` manual-cooldown rejections (since the API does not record a new run in those cases), while invalidating `erp-sync/runs` on `429` ERP rate-limit, `503`/HTTP error, and network failures; cached `status` timestamps remain untouched on all failure paths.
- On `/clientes/:code`, feedback and `reassignedCode` state are tagged with the route `:code` so switching profiles never carries stale feedback across customers without needing a `useEffect`.
