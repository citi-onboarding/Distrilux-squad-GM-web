## Context

Delivery 5 of the visual v2 rollout (ADR-0002). `GET /api/v1/erp-sync/status` reports, per resource, `lastSuccessAt` and `stale`, plus `erpUnavailable`. A `429` cooldown answer carries `retryAfterAt`. The prototype also showed record counts per lane and a day timeline; those would need data the status does not carry, so they stay out (the run list already shows counts).

## Decisions

1. **`SyncCables`** (features/erp-sync): presentational, from the status and a `syncing` flag. A row per resource: name, state text, time; an SVG cable (`aria-hidden`) with a base stroke and, by state, a lit stroke (ok), a dashed amber stroke (stale or never), or a dashed red stroke (ERP down). While `syncing`, a pulse runs along each cable by `stroke-dashoffset` (3 infinite animations, only while the request is pending).
2. **`CooldownRing`** (features/erp-sync): an SVG circle whose `stroke-dashoffset` is set from the remaining share of the cooldown, ticking once per second; the total is the time from the 429 answer to `retryAfterAt`. At `retryAfterAt` it calls `onDone`, and the page enables the button.
3. **The page owns the cooldown.** `SyncRunsSection` reads `retryAfterAt` from the 429 body (`triggerErpSyncProblemSchema`) and keeps it until it passes; the existing banner messages stay.
4. **Motion.** Idle cables are static; reduced motion hides the pulse; the scene pauses when hidden. No blur.

## Risks

- The ring re-renders once per second during a cooldown; `stroke-dashoffset` repaints without layout, and the "Liberado às" text does not change.
