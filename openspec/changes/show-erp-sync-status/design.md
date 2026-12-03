## Context

`pta-api` exposes `GET /api/v1/erp-sync/status` (all roles: per resource `lastSuccessAt` and `stale`, `oldestSuccessAt`, `lastRun`, `erpUnavailable`) and `GET /api/v1/erp-sync/runs` (administrators: today's runs with per-resource counts and error kinds). In `pta-web`, `AppShell` already renders `SyncStatus` ("Sincronizado com o ERP às …" / "ERP fora do ar · dados das …") and an offline banner, but `PortalShell` passes the fixed values `"online"` and `"21:40"`. The `/sync` route is already restricted to `ADMINISTRADOR` and renders a placeholder.

## Goals / Non-Goals

**Goals:**

- Real synchronization state in the top bar of signed-in screens.
- A reusable outdated-data warning, applied to the current portal sections.
- The administrator's list of today's runs.

**Non-Goals:**

- Real business screens, on-demand runs, older days, and API changes.

## Decisions

### 1. A new `erp-sync` feature

`src/features/erp-sync/` holds the API functions (Zod-validated, with the `ApiClient` injected), the TanStack Query options, the time and label formatting, the warning, and the runs list. `src/app` composes it into `PortalShell` and the section pages, because a feature must not import another feature (`AGENTS.md`).

### 2. The top bar shows the oldest last success

The top bar covers every screen, so it shows `oldestSuccessAt`, the rule ADR-002 decision 11 gives for screens that combine resources. Alternative rejected: the last run's end time, which would show a recent time even when one resource has not succeeded for hours.

### 3. A third indicator state

`SyncStatus` gains a `pending` state with the text "Aguardando a primeira sincronização com o ERP", used when `oldestSuccessAt` is null, even if the ERP is also unavailable, because there is no time of the data to show. Alternative rejected: hiding the indicator, which would look the same as a broken status request.

### 4. No indicator when the status fails

When the status request fails, the shell renders no indicator and no warning instead of a stale or invented time. The screens keep working; the query retries on its normal schedule.

### 5. Refresh on screen open and tab focus, never on a timer

`pta-api` sessions expire after 8 hours without activity, and every authenticated request extends them (ADR-0001, decision 2). A timer that requested the status every minute would keep the session of an unattended computer alive forever. So both queries are refreshed only when a screen opens (`refetchOnMount`) and when the user returns to the tab (`refetchOnWindowFocus`), at most once a minute (`staleTime` of 60 seconds), with no `refetchInterval`. They have no immediate retry either: a failed request waits for the next screen or focus, so a broken status never blocks the screen. The status query is shared by the top bar and the warning through the same query key, so each screen makes one request.

Alternatives rejected: a 60-second `refetchInterval`, found in the self-review to defeat the inactivity expiration; and a status request that does not extend the session, which would change the session rule of ADR-0001 for every client and needs a team decision.

Trade-off: a user who stays on one screen without interacting sees an ERP outage only after opening another screen or returning to the tab.

### 6. Times in America/Recife

Times are parsed with `parseAbsolute` and formatted as `HH:MM` with `Intl.DateTimeFormat("pt-BR", { timeZone: "America/Recife" })`, the time zone ADR-002 uses for the DistriLux day.

### 7. Resources per section

The section-to-resources map lives in `src/app/portal-sections.ts`, next to the section copy:

| Section                                              | Resources              |
| ---------------------------------------------------- | ---------------------- |
| Clientes, Painel do comercial, Fila do financeiro    | customers, receivables |
| Pedidos                                              | customers, products    |
| Clientes em risco, Contratos e avisos                | customers              |
| Triagem, Usuários, Carga do histórico, Sincronização | none                   |

The real screens of S2-05 to S2-08 render the same warning with their own resources.

### 8. Error labels

Error kinds come from the API's `ErpErrorKind`, plus `storage`, which the API records when the portal database could not be read or written during a run. Unknown kinds are shown as "Erro desconhecido" so a new kind never breaks the screen; the schema accepts any string for `errorKind`.

## Risks / Trade-offs

- [The top bar requests the status on each screen and tab return] → At most once a minute; the status reads only indexed rows and is shared through the query cache.
- [The prototype pages without a session keep the sample indicator] → They are demos, outside the signed-in portal.

## Migration Plan

No migration. The change replaces fixed values and a placeholder.

## Open Questions

None.
