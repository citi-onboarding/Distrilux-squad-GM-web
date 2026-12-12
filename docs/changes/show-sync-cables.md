---
change_id: show-sync-cables
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [visual-v2, erp-sync, motion]
related_adrs: [ADR-0002]
openspec_change: openspec/changes/show-sync-cables/
---

# ERP lines and cooldown ring (web, visual v2 delivery 5 of 6)

## Objective

Match the approved visual v2 Synchronization screen: one transmission cable per ERP resource, so the state of each reads at a glance, and a ring on "Sincronizar agora" that shows when a manual run is allowed again.

## Change made

- **`SyncCables`** (features/erp-sync): a "Linhas do ERP" region between an "ERP" and a "Portal" node, one cable per resource of `GET /api/v1/erp-sync/status`, in the API's order, with the state in text ("Em dia", "Desatualizado", "Nunca sincronizado", "ERP indisponível") and the last success time in Recife time. The cables are decorative SVG (`aria-hidden`): lit (ok), dashed amber (stale or never), dashed red (ERP down), drawn with design-system tokens.
- **Pulse:** only while "Sincronizar agora" is pending, a pulse runs along each cable (`stroke-dashoffset`); hidden with reduced motion; paused when hidden (`usePauseWhenHidden`).
- **`CooldownRing`** (features/erp-sync): after a `429` with `retryAfterAt`, `SyncRunsSection` keeps the button disabled until then, with a ring emptying once per second (`stroke-dashoffset`) and "Liberado às HH:MM" (linked by `aria-describedby`); at that time the button enables itself. A `429` without `retryAfterAt` (ERP usage limit) shows no ring.
- **No new data:** only the status the screen already reads and the 429 body. The prototype's per-lane counts and day timeline are left out; the run list already has counts.
- **e2e counter:** the infinite-animation counter leaves out the indicators ADR-0002 exempts (`ds-spin`, `ds-shimmer`, `ds-ping`), as the ADR states.
- **Tests:** `src/app/erp-sync-status.test.tsx` (cables, ERP down, pulse only while pending, ring until `retryAfterAt`, ring emptying, no ring without a retry time), and in `e2e/visual-identity.spec.ts` the screens "sync lines" and "sync lines while syncing" and a hidden-tab pause test.
- **Docs:** `DESIGN.md` (ERP lines).

## Resulting behavior

- The Synchronization screen shows the three resources as cables with their state and time.
- When the ERP is down, every cable says "ERP indisponível".
- While a manual run is in progress, pulses run on the cables; they stop when it ends.
- After the manual cooldown answer, the button stays disabled with a ring and "Liberado às HH:MM", and enables itself at that time.

## Impact

- **Screens:** `/sync`. No API, route, or message change; the existing banners stay.
- **Components:** new `SyncCables`, `CooldownRing`; changed `SyncRunsSection`.
- **API, environment, dependencies:** none.
- **Motion:** idle, the cables are static (0 layouts). While a run is pending, 3 pulses run; SVG stroke animations run on the main thread, which costs about 146 ms/s at a 6× slower CPU on a phone, at 60 fps with no slow frames, only during the request.

## Validations executed

- **Red:** `Tests 5 failed | 20 passed (25)` on `src/app/erp-sync-status.test.tsx`.
- **Green:** `Tests 25 passed (25)`, then `Tests 833 passed (833)`; visual e2e `44 passed`.
  - On the way: while syncing the page counted 5 infinite animations (3 pulses, the button spinner, the live dot). The spinner and the live dot are exempt by ADR-0002; the e2e counter now leaves them out.
- **Reverse proofs:** 12 defects introduced on purpose; all are caught (`~/PTA/visual-v2-evidence/d5-reverse.log`): ERP down not shown, stale shown as ok, never-synced with a time, a pulse always on, no pulse while syncing, the button enabled during the cooldown, the ring never ending, the ring not emptying, a ring without a retry time, the pulse with reduced motion, no pause on a hidden tab, the pulse stuck after the run ends.
  - Missed at first, then fixed: no pause on a hidden tab. A test now hides the tab while syncing and checks the pulses stop.
- **Review fixes (`citi-review-change`):** 2 findings, fixed:
  - five new hex colors outside the design tokens: replaced by `--color-info`, `--color-surface-track`, `--color-warning`, `--color-warning-dot`, `--color-danger`, `--color-danger-dot`, and `--color-brand-light`;
  - the "none runs after" part of the pulse scenario had no test: the test now ends the request and checks the pulses are gone (proof "pulse stuck after the run ends" caught).
  - Observation applied: a dead class removed.

### Gates

- `pnpm format:check`: exit 0.
- `pnpm verify`: `Tests 833 passed (833)`; `openspec validate --all --strict` `Totals: 25 passed, 0 failed (25 items)`.
- `pnpm build`: exit 0.
- `pnpm test:coverage`: `Tests 833 passed (833)`; all files `95.86` statements, `88.29` branches, `97.65` functions, `96.55` lines.
- `pnpm test:datetime-timezones`: `Tests 7 passed (7)`.
- `pnpm test:e2e`: `95 passed`.

### Manual check

- `vite preview` of the build with a mocked API (customers ok, products stale, receivables never; a cooldown answer), screenshots at 1280 × 800 and 390 × 844 (`~/PTA/visual-v2-evidence/d5-*.png`). The "Liberado às" line is aligned left on phones after this check.
- CPU throttled, 5 s (`~/PTA/visual-v2-perf/measure-sync.mjs`):

  | Screen                   | Frame rate | Slow frames | Layouts | Main thread | Infinite animations        |
  | ------------------------ | ---------- | ----------- | ------- | ----------- | -------------------------- |
  | `/sync`, 390 px, CPU 6×  | 60 fps     | 0%          | 0       | 271 ms      | 1 (live dot)               |
  | Syncing, 390 px, CPU 6×  | 60 fps     | 0%          | 0       | 731 ms      | 5 (3 pulses, spinner, dot) |
  | `/sync`, desktop, CPU 4× | 60 fps     | 0%          | 0       | 224 ms      | 1 (live dot)               |
  | Syncing, desktop, CPU 4× | 60 fps     | 0%          | 0       | 478 ms      | 5 (3 pulses, spinner, dot) |

- Not checked: Safari, not available on this Linux machine.
- CI is down; every gate ran locally on 2026-12-11.

## Related artifacts

- Proposal: [`openspec/changes/show-sync-cables/proposal.md`](../../openspec/changes/show-sync-cables/proposal.md)
- Specification: [`erp-sync` delta](../../openspec/changes/show-sync-cables/specs/erp-sync/spec.md)
- Design: [`design.md`](../../openspec/changes/show-sync-cables/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/show-sync-cables/tasks.md)
- ADR: [ADR-0002](../adr/0002-visual-identity-v2.md). No new ADR: the cables follow its motion budget, and the e2e now applies its existing exemption for status indicators. No dependency, provider, boundary, or contract changes.

## Usage

Not applicable: the trigger works as before; it now also waits for the cooldown on its own.

## Implementation notes

- A `429` with `retryAfterAt` is the one source of the cooldown; nothing is guessed from the 5-minute rule.
