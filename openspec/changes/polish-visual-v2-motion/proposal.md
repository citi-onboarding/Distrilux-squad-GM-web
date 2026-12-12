## Why

Visual v2 (delivery 6 of 6, the last) adds the small touches of the approved prototype: figures that count up, bars that grow, an order status trail that draws itself, a toast with the brand bolt, and an empty state with a bolt. They make the portal feel alive without costing idle work.

## What Changes

- `CountUpNumber` (shared): a figure counts from zero to its value in at most 800 ms with `requestAnimationFrame`; assistive technologies read only the final value; with reduced motion it shows the value at once. Used by the commercial panel's week figures.
- `ProgressBar` fills by `scaleX` instead of `width`, and grows from zero when it appears.
- `Timeline` (the order status trail) draws its entries one after another (opacity and `translateY`, once).
- `Toast` shows the bolt in a gold tile and slides in by `transform`.
- `EmptyState` shows a bolt when no icon is given.
- Nothing here loops: none adds an infinite animation, and all stand still with reduced motion.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: count-up figures, growing bars, the drawn status trail, the toast, and the empty state bolt.

## Impact

- Web only: `src/shared/ui/` (`kpi-card`, `progress-bar`, `timeline`, `toast`, `empty-state`), new `src/shared/ui/count-up-number.tsx` and `src/shared/lib/motion/use-count-up.ts`, and `src/features/commercial-panel/components/week-summary.tsx`.
- No API, route, or environment change.
