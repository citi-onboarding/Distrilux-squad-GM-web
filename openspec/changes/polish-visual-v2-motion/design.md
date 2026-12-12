## Context

The last delivery of the visual v2 rollout (ADR-0002, rule 7: counters use `requestAnimationFrame`, last at most 800 ms, and expose only the final value).

## Decisions

1. **`useCountUp(value, durationMs = 800)`** (shared/lib/motion) returns the number to show; it eases out over `requestAnimationFrame`, starts from zero on mount and from the last value on change, and returns the value at once with reduced motion (`matchMedia`). **`CountUpNumber`** renders the animated text `aria-hidden` and the final formatted value in `sr-only`. `KpiCard.value` accepts a node, so the panel passes `CountUpNumber`.
2. **`ProgressBar`** sets `transform: scaleX(p)` with `origin-left`; a keyframe `ds-bar-grow` from `scaleX(0)` runs once (its end is the inline transform).
3. **`Timeline`** entries get `--i` and the class `ds-trail-in` (opacity and `translateY`, 0.4 s, delay `--i × 80 ms`, once).
4. **`Toast`** gets a gold tile with the bolt and `ds-toast-in` (translateY). No auto-dismiss: a status that disappears on a timer would need a pause on hover and focus (WCAG 2.2.1), and the current toasts already have "Fechar".
5. **`EmptyState`** uses a shared `BoltIcon` when no `icon` is given, static (the prototype's floating bolt would be one more infinite animation on every empty screen).
