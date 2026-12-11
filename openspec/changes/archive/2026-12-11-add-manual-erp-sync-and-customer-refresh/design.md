## Context

See `proposal.md` (Why) for user motivation and the companion `Distrilux-squad-GM-api` change `add-manual-erp-sync-and-customer-refresh` for the server contract. Currently:

- `src/app/routes/sync-runs-section.tsx` renders `PageHeader` and `SyncRunsList` using `useErpSyncRunsQuery(apiClient)`. Top-bar sync state uses `useErpSyncStatusQuery(apiClient)` under `erpSyncQueryKeys.status()`, refreshed only on mount/focus (never on a timer, per `pta-api` ADR-0001).
- `src/features/auth/types/auth.ts` limits `/sync` and its navigation link `"Sincronização com o ERP"` to `ADMINISTRADOR`.
- `src/app/routes/customer-profile-page.tsx` renders `CustomerProfileView` using `useCustomerProfileQuery(apiClient, code)` under `customerQueryKeys.profile(code)`. `CustomerProfileView` displays `dataAsOf` in `PageHeader.subtitle` using `formatDataAsOf` (`dd/mm/aaaa HH:MM` in `America/Recife`).

## Goals / Non-Goals

**Goals:**

- Reuse existing TanStack Query caches, `ApiClient` injection, `parseAbsolute` timezone formatters (`America/Recife`), `PageHeader.actions`, `Button`, and `Banner` primitives.
- Keep `erp-sync` and `customers` features strictly isolated (no cross-feature imports; page routes compose props).
- Preserve displayed data and timestamps whenever a manual sync or single-customer refresh is throttled, conflicts, or fails.
- Validate all new API responses and cooldown Problem Details fields with Zod at each feature boundary.

**Non-Goals:**

- Introducing polling intervals, toast queues, or duplicating server state in global client stores.
- Changing the static `/prototype/customer-profile` page.
- Modifying the strict schema of `GET /api/v1/erp-sync/runs` items (kept identical by the API change).

## Decisions

### 1. Manual sync API boundary and feedback mapper inside `src/features/erp-sync/`

- Export `triggerErpSyncResponseSchema = z.strictObject({ run: erpSyncRunSchema, status: erpSyncStatusSchema })` (reusing the extracted `erpSyncRunSchema`) and `triggerErpSyncProblemSchema` (parsing optional `type` and optional `retryAfterAt: z.iso.datetime()` from `ApiError.body`) in `src/features/erp-sync/api/erp-sync-schemas.ts`.
- Export `triggerManualErpSync(client)` posting to relative path `"/api/v1/erp-sync/runs"` and `useTriggerManualErpSyncMutation(client)` in `erp-sync-queries.ts`.
- On mutation `onSuccess`: write `data.status` directly into `erpSyncQueryKeys.status()` (immediately updating both the top bar and the Synchronization screen subtitle), prepend `data.run` into cached `erpSyncQueryKeys.runs()` (deduplicated by `id`), and invalidate `erpSyncQueryKeys.runs()` without `retry`.
- On mutation `onError`: capture the `previousSyncedAt` (`statusQuery.data?.oldestSuccessAt ?? null`) snapshot and keep the cached `status` timestamp untouched. For ERP `429` (`https://distrilux.dev/problems/erp-rate-limited`) or `503`/other server errors (not `409` or cooldown `429`), invalidate `erpSyncQueryKeys.runs()` so any newly recorded failed run is shown in today's list.
- Format all outcomes in a pure helper `src/features/erp-sync/lib/format-manual-sync.ts` returning `{ tone: "success" | "warning" | "danger"; role: "status" | "alert"; message: string }` in `pt-BR`, formatting `retryAfterAt` and timestamps through `formatRecifeTime` (`parseAbsolute` in `America/Recife`).
- _Alternative rejected:_ Relying strictly on `error.body.detail` text for cooldown rendering. Parsing structured `type` and ISO `retryAfterAt` with Zod guarantees deterministic `America/Recife` formatting via `parseAbsolute` and isolates copy from backend phrasing changes.

### 2. Grant `GERENTE` access to `/sync` in `src/features/auth/types/auth.ts`

- Append `{ id: "sync", label: "Sincronização com o ERP", to: "/sync" }` to `ROLE_NAVIGATION_ITEMS.GERENTE` (keeping `/painel` first as home route and preserving the order of the first six entries) and change `PORTAL_ROUTE_PERMISSIONS["/sync"]` to `["ADMINISTRADOR", "GERENTE"]`.
- Update `SyncRunsSection`'s kicker appropriately (keeping `"Sincronização com o ERP"` as heading) and add the `PageHeader` subtitle displaying `"Última sincronização concluída às HH:MM."` when `statusQuery.data?.oldestSuccessAt` is available (plus `"Sincronizar agora"` in `PageHeader.actions`).
- _Alternative rejected:_ Duplicating a separate trigger widget on `/painel` for `GERENTE`. The task places "Sincronizar agora" on the Synchronization screen, and reusing `/sync` gives administrators and managers one accessible experience.

### 3. Single-customer refresh mutation inside `src/features/customers/`

- Add `refreshCustomerProfile(client, code)` posting to `/api/v1/customers/${encodeURIComponent(code)}/refresh` validated with the existing `customerProfileSchema`.
- Add `useRefreshCustomerProfileMutation(client, code)` in `src/features/customers/api/customers-queries.ts` (`retry: false`).
  - On `onSuccess(profile)`: call `queryClient.setQueryData(customerQueryKeys.profile(code), profile)` and `void queryClient.invalidateQueries({ queryKey: ["customers", "list"] })`.
  - On `onError(error)`:
    - If `error instanceof ApiError && error.status === 403`, remove/invalidate `customerQueryKeys.profile(code)` and flip local route state to render `<CustomerLoadProblem message="Este registro é de outra carteira." />` (removing the reassigned customer's data from screen immediately per RN-08 and ADR-0003 decision 5), also invalidating `["customers", "list"]`.
    - For `429`, `503`, `404`, or network errors, do not modify `customerQueryKeys.profile(code)`; pass a `Banner` alert built by a pure helper using the currently rendered `profile.dataAsOf` formatted with `formatDataAsOf` (`"Não foi possível atualizar agora. Mostrando dados de dd/mm/aaaa HH:MM."` on outage, `"O ERP atingiu o limite de uso. Não foi possível atualizar agora. Mostrando dados de dd/mm/aaaa HH:MM."` on `429`, and the corresponding unsynchronized variant when `profile.dataAsOf === null`).
- Pass optional `refreshAction` / `refreshFeedback` props into `CustomerProfileView` (so header places `"Atualizar do ERP"` as a secondary `Button` next to `Novo pedido` with `flex-wrap` for clean `390 px` wrapping, and `CustomerProfileView` stays purely presentational).
- Clear transient refresh feedback if the route `:code` parameter changes.
- _Alternative rejected:_ Invalidating and refetching `GET /api/v1/customers/:code` after `POST .../refresh` succeeds. The `POST` response already returns the validated `CustomerProfile`, avoiding a redundant HTTP round-trip and avoiding extending the session twice.

### 4. ADR assessment note

- No new architectural pattern, browser dependency, or state-management shift is introduced; the change follows `docs/architecture.md` and `docs/adr/0001-design-system.md`. Formal `Not applicable` ADR evaluation will be recorded in `docs/changes/add-manual-erp-sync-and-customer-refresh.md` during Consolidation.

## Risks / Trade-offs

- **[Deploy ordering with API]** → If Web ships before API, clicking "Sincronizar agora" or "Atualizar do ERP" receives `404`, and `GERENTE` receives `403` on `/sync`. Mitigation: cross-link both PRs and explicitly note that the API PR merges and deploys first.
- **[Mobile header wrapping with two actions on `/clientes/:code`]** → Adding "Atualizar do ERP" beside "Novo pedido" increases action width. Mitigation: wrap header actions cleanly with flex-wrap and verify zero horizontal overflow (`scrollWidth <= 390`) and zero axe violations in Playwright.
- **[Existing role-navigation tests asserting 6 items for `GERENTE`]** → Expanding `ROLE_NAVIGATION_ITEMS.GERENTE` to 7 items requires updating navigation unit/e2e expectations alongside the delta spec `portal-navigation`.
