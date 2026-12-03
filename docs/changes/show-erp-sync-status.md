---
change_id: show-erp-sync-status
date: 2026-12-03
status: in-progress
owners: [Tiago Dias Lins]
tags: [web, erp-sync, top-bar, accessibility]
related_adrs: []
openspec_change: openspec/changes/show-erp-sync-status/
---

# Real ERP sync state, outdated-data warnings, and the Synchronization screen (S2-03, web)

## Objective

Show users how fresh the ERP data is and when the ERP is down, and give the administrator today's synchronization runs (`pta-api` ADR-002, decisions 11 and 12). Before this change the top bar always said "Sincronizado com o ERP às 21:40", no screen warned about outdated data, and the Synchronization screen was a placeholder.

## Change made

- New feature `src/features/erp-sync/`:
  - `api/`: `fetchErpSyncStatus` and `fetchErpSyncRuns` with strict Zod schemas (`errorKind` accepts any string), and TanStack Query hooks refreshed every 60 seconds without an immediate retry;
  - `lib/format-erp-sync.ts`: `HH:MM` in America/Recife, resource names in Portuguese, run result, mode, and error labels, the top bar state, and the warning text;
  - `components/`: `StaleDataWarning` and `SyncRunsList`.
- `shared/ui`: `SyncStatus` gains the `pending` state ("Aguardando a primeira sincronização com o ERP"), and `AppShell` shows it without a time.
- `src/app`:
  - `portal-shell.tsx`: signed-in screens use the real status; the prototype pages without a session keep their sample indicator;
  - `portal-sections.ts`: the ERP resources of each section;
  - `routes/portal-section-page.tsx`: the warning above each section;
  - `routes/sync-runs-section.tsx`: the Synchronization screen with today's runs.

## Resulting behavior

- Top bar of signed-in screens: "Sincronizado com o ERP às HH:MM" with the oldest last success; "ERP fora do ar · dados das HH:MM" plus the offline notice when the last run failed for every resource; "Aguardando a primeira sincronização com o ERP" before the first success; nothing when the status request fails.
- Each section warns "Os dados de … podem estar desatualizados. Última sincronização às HH:MM." or "Os dados de … ainda não foram sincronizados com o ERP." when one of its resources is stale. Sections without ERP data (Triagem, Usuários, Carga do histórico, Sincronização) never warn.

  | Section                                              | Resources              |
  | ---------------------------------------------------- | ---------------------- |
  | Clientes, Painel do comercial, Fila do financeiro    | customers, receivables |
  | Pedidos                                              | customers, products    |
  | Clientes em risco, Contratos e avisos                | customers              |
  | Triagem, Usuários, Carga do histórico, Sincronização | none                   |

- The administrator's Synchronization screen lists today's runs, most recent first: start time, duration, result (Sucesso, Parcial, Falhou), and per resource the mode, records read, changed, and rejected, and the error in Portuguese. It says "Nenhuma sincronização hoje." or "Não foi possível carregar as sincronizações." when that applies. Other roles see "Você não tem acesso a esta página" and the runs are not requested.

## Impact

- **API contract:** consumes `GET /api/v1/erp-sync/status` and `GET /api/v1/erp-sync/runs` from the API part of S2-03 (`pta-api` change `add-erp-sync-run-history`) unchanged. This PR should be merged after the API one.
- **Requests:** one status request per minute per open tab, shared by the top bar and the warning through the query cache; one runs request per minute on the Synchronization screen.
- **Security:** the runs are requested only from the administrator's route; the API enforces the same rule. Nothing secret is shown or stored.
- **Next screens:** S2-05 to S2-08 render `StaleDataWarning` with their own resources.

## Validations executed

Run on `feat/s2-03-sync-visibility-web` on 2026-12-03:

- Red: `pnpm vitest run src/features/erp-sync src/app/erp-sync-status.test.tsx src/app/router.test.tsx src/shared/ui/feedback-primitives.test.tsx` → `Test Files 6 failed | 1 passed (7)`, `Tests 8 failed | 38 passed (46)`: the four feature files could not import the missing feature, the top bar still said "às 21:40", the Synchronization screen had no list, and `SyncStatus` rendered "dados das undefined" for `pending`.
- Green: `pnpm vitest run src/features/erp-sync src/app src/shared/ui` → `Test Files 14 passed (14)`, `Tests 114 passed (114)`; `pnpm lint` clean.
- Refactor: the app uses the feature's query hooks, the Synchronization screen moved to its own file, and the runs table header comes from a list; the same `114` tests passed again.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → `Test Files 27 passed (27)`, `Tests 237 passed (237)`, `openspec validate --all --strict` `4 passed, 0 failed`, `skills:check` passes.
- `pnpm test:coverage` → `Tests 237 passed (237)`; `features/erp-sync` 100% lines; `portal-shell.tsx`, `portal-section-page.tsx`, and `sync-runs-section.tsx` 100% lines.
- `pnpm build` → built; Vite warns that the main chunk (506.73 kB) is above its 500 kB advice limit.
- `pnpm test:e2e` → `9 passed`, including the two new tests in `e2e/erp-sync.spec.ts` (ERP outage and today's runs without WCAG 2.1 A/AA violations; no horizontal overflow at 390 px). The first run failed because the test picked the hidden mobile copy of the indicator; the test now checks the visible one.
- `openspec validate show-erp-sync-status --strict` → valid.

## Related artifacts

- Proposal: [`openspec/changes/show-erp-sync-status/proposal.md`](../../openspec/changes/show-erp-sync-status/proposal.md)
- Specification: [`openspec/changes/show-erp-sync-status/specs/erp-sync/spec.md`](../../openspec/changes/show-erp-sync-status/specs/erp-sync/spec.md)
- Design: [`openspec/changes/show-erp-sync-status/design.md`](../../openspec/changes/show-erp-sync-status/design.md)
- Tasks: [`openspec/changes/show-erp-sync-status/tasks.md`](../../openspec/changes/show-erp-sync-status/tasks.md)
- API part: `pta-api/docs/changes/add-erp-sync-run-history.md`

## Usage

A new screen shows the warning with the resources it displays:

```tsx
const statusQuery = useErpSyncStatusQuery(apiClient);

<StaleDataWarning
  status={statusQuery.data}
  resources={["customers", "receivables"]}
/>;
```

## Implementation notes

- The status query uses the same key in the top bar and the sections, so a screen makes one status request.
- After a failed refresh the last loaded status stays on screen until the next successful refresh.
- The bundle size warning is not caused by this change alone (the login and portal screens were merged since the last measured build at 462 kB); code splitting is a possible future improvement.
