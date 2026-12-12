---
change_id: polish-visual-v2-motion
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [visual-v2, design-system, motion]
related_adrs: [ADR-0002]
openspec_change: openspec/changes/polish-visual-v2-motion/
---

# Visual v2 polish (web, visual v2 delivery 6 of 6)

## Objective

Add the small touches of the approved prototype (figures that count up, bars that grow, an order status trail that draws itself, the bolt in the toast and the empty state) without adding idle work.

## Change made

- **`useCountUp`** (shared/lib/motion) and **`CountUpNumber`** (shared/ui): a figure counts from zero (or from the value shown, when it changes) to its value with `requestAnimationFrame`, easing out in at most 800 ms; the animated text is `aria-hidden` and the final value is `sr-only`; with reduced motion the value shows at once. `KpiCard.value` accepts a node; the commercial panel's three week figures count up.
- **`ProgressBar`** fills by `transform: scaleX()` (no `width`), growing from zero once (`ds-bar-grow`).
- **`Timeline`** reveals its entries one after another (`ds-trail-in`: opacity and `translateY`, 80 ms apart, once). The order history uses it.
- **`Toast`** shows the bolt in a gold tile and slides in (`ds-toast-in`). No auto-dismiss: a status that vanishes on a timer would need a pause on hover and focus (WCAG 2.2.1).
- **`EmptyState`** shows a static decorative bolt (`BoltIcon`) when no icon is given.
- Nothing loops; all of it stands still with reduced motion.
- **Tests:** `src/shared/ui/visual-polish.test.tsx`, `src/features/commercial-panel/__tests__/week-summary.test.tsx`, a "runs once" check in `src/shared/styles/design-tokens.test.ts`; `src/app/commercial-panel.test.tsx` now reads the figures by their screen-reader text.

## Resulting behavior

- The commercial panel's week figures count up when the panel opens.
- Progress bars grow from zero when they appear.
- The order history draws its entries in sequence.
- Toasts and empty states carry the brand bolt.

## Impact

- **Screens:** the commercial panel, the order detail, every empty state, toasts, and screens with progress bars. No text, route, or API change.
- **Components:** new `CountUpNumber`, `BoltIcon`, `useCountUp`; changed `KpiCard`, `ProgressBar`, `Timeline`, `Toast`, `EmptyState`, `WeekSummary`.
- **API, environment, dependencies:** none.

## Validations executed

- **Red:** `src/shared/ui/visual-polish.test.tsx` failed to resolve `./count-up-number` (the module did not exist).
- **Green:** `Tests 6 passed (6)`, then `Tests 842 passed (842)`.
  - ESLint refused a `setState` inside the count-up effect for reduced motion; the hook now returns the value directly in that case.
  - One unrelated run failed `document-triage-actions.test.tsx > asks for the list again after a forward` once; three reruns passed. Recorded as an intermittent test, not changed here.
- **Reverse proofs:** 10 defects introduced on purpose; all are caught (`~/PTA/visual-v2-evidence/d6-reverse.log`): counting past 800 ms, not starting from zero, counting with reduced motion, screen readers hearing the count, the bar back on `width`, the trail not staggered, the empty state without the bolt, the toast without the bolt, the panel without counting, the trail looping.
  - Missed at first, then fixed with stronger tests: counting with reduced motion (the test now changes the value), the panel without counting (a `WeekSummary` test), the trail looping (a CSS check that the polish rules never loop).
- **Review (`citi-review-change`):** 1 finding, fixed: `commercial-panel.test.tsx` would find each figure twice once the count reaches its value (visible and screen-reader text), which made it depend on machine speed; it now reads the screen-reader text. Observation applied: the spec now says a changed value counts from the value shown.

### Gates

- `pnpm format:check`: exit 0.
- `pnpm verify`: `Tests 846 passed (846)`; `openspec validate --all --strict` `Totals: 26 passed, 0 failed (26 items)`.
- `pnpm build`: exit 0.
- `pnpm test:coverage`: `Tests 846 passed (846)`; all files `95.9` statements, `88.47` branches, `97.67` functions, `96.58` lines.
- `pnpm test:datetime-timezones`: `Tests 7 passed (7)`.
- `pnpm test:e2e`: `95 passed`.

### Manual check

- `vite preview` of the build: the design system showcase at 1280 × 800 (`~/PTA/visual-v2-evidence/d6-showcase.png`): KPI figures, grown bars, the status trail, the empty state bolt.
- CPU throttled, 5 s idle (`~/PTA/visual-v2-perf/measure-web.mjs`):

  | Screen                         | Frame rate | Slow frames | Layouts | Main thread |
  | ------------------------------ | ---------- | ----------- | ------- | ----------- |
  | `/entrar`, 390 px, CPU 6×      | 60 fps     | 0%          | 0       | 360 ms      |
  | Design system, 390 px, CPU 6×  | 60 fps     | 0%          | 0       | 377 ms      |
  | `/entrar`, desktop, CPU 4×     | 60 fps     | 0%          | 0       | 289 ms      |
  | Design system, desktop, CPU 4× | 60 fps     | 0%          | 0       | 304 ms      |

- Not checked: Safari, not available on this Linux machine.
- CI is down; every gate ran locally on 2026-12-11.

## Related artifacts

- Proposal: [`openspec/changes/polish-visual-v2-motion/proposal.md`](../../openspec/changes/polish-visual-v2-motion/proposal.md)
- Specification: [`design-system` delta](../../openspec/changes/polish-visual-v2-motion/specs/design-system/spec.md)
- Design: [`design.md`](../../openspec/changes/polish-visual-v2-motion/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/polish-visual-v2-motion/tasks.md)
- ADR: [ADR-0002](../adr/0002-visual-identity-v2.md). No new ADR: the counters follow its rule 7 and every effect runs once.

## Usage

`<KpiCard value={<CountUpNumber value={cents} format={formatBrl} />} />`: pass a formatter that rounds, since the count runs over fractions.

## Implementation notes

- In tests, read a counting figure by its screen-reader text (`{ selector: ".sr-only" }`): the visible text reaches the same value at the end.
