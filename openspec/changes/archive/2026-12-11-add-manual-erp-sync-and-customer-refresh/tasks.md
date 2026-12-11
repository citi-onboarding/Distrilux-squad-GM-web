## 1. SDD

- [x] 1.1 Record companion API contract and resolved UI decisions in `proposal.md` and `design.md`
- [x] 1.2 Write delta specifications for `erp-sync`, `customers`, and `portal-navigation` covering observable requirements and scenarios
- [x] 1.3 Run `openspec validate add-manual-erp-sync-and-customer-refresh --strict` with zero errors

## 2. Red

- [x] 2.1 Developer writes failing unit and integration (MSW) tests for `triggerManualErpSync`, Zod validation of `{ run, status }`, cooldown Problem Details formatting (`America/Recife` via `parseAbsolute`), "Sincronizar agora" loading/disabled state, `200` `success` updating the shown time and top bar and run list, `200` `partial` naming failed resources, `409` already-running message keeping the previous timestamp, `429` cooldown message stating when to retry (`HH:MM`) keeping the previous timestamp, `429` ERP usage-limit alert keeping the previous timestamp, `503` / network-error alert keeping the previous timestamp while refreshing today's runs, and no background polling timer
- [x] 2.2 Developer writes failing unit and integration (MSW) tests for updated `GERENTE` navigation (7 items including `"Sincronização com o ERP"` at `/sync`) and `/sync` route access (`ADMINISTRADOR` and `GERENTE` allowed; `VENDEDOR` and `FINANCEIRO` denied with no runs request)
- [x] 2.3 Developer writes failing unit and integration (MSW) tests for `refreshCustomerProfile`, "Atualizar do ERP" loading/disabled state on `/clientes/:code`, `200` success updating displayed fields/credit/overdue receivables and `"Dados de dd/mm/aaaa HH:MM"` plus invalidating customer list queries, `403` post-refresh portfolio reassignment replacing the profile with `"Este registro é de outra carteira."`, and `429` / `503` / network-error alerts keeping the previous profile data and `dataAsOf` timestamp unchanged
- [x] 2.4 Developer writes failing Playwright + axe accessibility tests covering `/sync` ("Sincronizar agora") and `/clientes/:code` ("Atualizar do ERP") across success, `429`, and outage outcomes at desktop and `390 px` widths
- [x] 2.5 Run the targeted Vitest test files and capture the failing Red output

## 3. Green

- [x] 3.1 Update `ROLE_NAVIGATION_ITEMS.GERENTE` and `PORTAL_ROUTE_PERMISSIONS["/sync"]` in `src/features/auth/types/auth.ts`
- [x] 3.2 Extract `erpSyncRunSchema`, add `triggerErpSyncResponseSchema` and `triggerErpSyncProblemSchema` in `src/features/erp-sync/api/erp-sync-schemas.ts`, add `triggerManualErpSync` in `src/features/erp-sync/api/erp-sync-api.ts`, add `useTriggerManualErpSyncMutation` in `src/features/erp-sync/api/erp-sync-queries.ts`, and add `src/features/erp-sync/lib/format-manual-sync.ts`
- [x] 3.3 Update `src/app/routes/sync-runs-section.tsx` to display the current synchronization timestamp summary, the `"Sincronizar agora"` / `"Sincronizando..."` button in `PageHeader.actions`, and outcome feedback `Banner` without altering previous timestamps on conflict/throttling/failure
- [x] 3.4 Add `refreshCustomerProfile` in `src/features/customers/api/customers-api.ts`, `useRefreshCustomerProfileMutation` in `src/features/customers/api/customers-queries.ts`, `src/features/customers/lib/format-customer-refresh.ts`, optional `refreshAction` and `refreshFeedback` slots in `src/features/customers/components/customer-profile-view.tsx` (wrapping cleanly at `390 px`), and wire refresh handling (including post-refresh `403` state reset and clearing feedback on `:code` change) in `src/app/routes/customer-profile-page.tsx`
- [x] 3.5 Re-run the targeted test files and capture the passing Green output

## 4. Refactor

- [x] 4.1 Clean up formatting helpers and route wiring (shared Problem Details type constants in `src/features/erp-sync/api/erp-sync-schemas.ts`) for clarity without altering observable behavior or introducing cross-feature imports
- [x] 4.2 Re-run the targeted test files to confirm they remain green and capture the Refactor output

## 5. Consolidation

- [x] 5.1 Run full verification gates: `pnpm format:check`, `pnpm verify` (passed locally with CI 4-CPU parity `CI=true OPENSPEC_TELEMETRY=0 taskset -c 0-3 pnpm verify` — `56/56`, `618/618`, `spec:validate` `16/16`, `skills:check`), `pnpm test:coverage --maxWorkers=4`, `pnpm test:datetime-timezones`, and `pnpm build` (`pnpm test:e2e` is outside `ci-web.yml` and blocked locally by missing `libnspr4.so`)
- [x] 5.2 Write `docs/changes/add-manual-erp-sync-and-customer-refresh.md` from `docs/templates/change.md`, update `docs/changes/README.md`, and record the ADR `Not applicable` evaluation
- [x] 5.3 Review the diff against `AGENTS.md` rules and prepare the cross-linked pull request description targeting `develop` (noting the API PR merges first)
