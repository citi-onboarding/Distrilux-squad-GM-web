## Why

Visual v2 (delivery 5 of 6) shows the ERP synchronization as transmission cables, one per resource, between the ERP and the portal, so the state of each resource reads at a glance. It also shows, on the "Sincronizar agora" button, how long until a manual run is allowed again. Today the screen has only the run list and a text banner.

## What Changes

- A "Linhas do ERP" card above today's runs: the ERP on one side, the portal on the other, and one cable per resource the status API reports (clientes, produtos, títulos), each with its last success time in Recife time and its state in text: "Em dia", "Desatualizado", "Nunca sincronizado", or "ERP indisponível".
- While a manual run is in progress, each cable carries a running pulse.
- After a 429 with `retryAfterAt` (the manual cooldown), "Sincronizar agora" stays disabled until that time, with a ring that empties as the time approaches and the text "Liberado às HH:MM"; it enables itself at that time.
- Only data the API already provides; no new request, no polling.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `erp-sync`: resource cables and the cooldown ring on the Synchronization screen.

## Impact

- Web only: `src/app/routes/sync-runs-section.tsx` and `src/features/erp-sync/components/`.
- No API, route, or environment change.
