---
change_id: energize-sign-in-screen
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [visual-v2, sign-in, motion, performance]
related_adrs: [ADR-0002]
openspec_change: openspec/changes/energize-sign-in-screen/
---

# Energized sign-in (web, visual v2 delivery 2 of 6)

## Objective

Turn the sign-in into the approved visual v2 scene: the DistriLux power grid at night, with a pulse running down a cable to the card and the mark lighting up when it arrives. The scene stays within the animation performance budget of ADR-0002, and the form works from the first frame.

## Change made

- **`AuthScreenLayout`** (features/auth) is now the scene:
  - the `h1` "Portal DistriLux: pedidos, crédito e carteira no mesmo lugar." stays, for screen readers only;
  - `PowerGridScene` in the background;
  - the feed cable down to the card;
  - one card holding `EnergizedBrandMark`, "DistriLux", and the step.
  - `usePauseWhenHidden` pauses the scene when it cannot be seen.
- **Removed:** the marketing column (headline, paragraph, three highlights, "Distribuidora de materiais elétricos") and the eyebrows of the step cards ("Acesso ao portal", "Primeiro acesso", "Verificação em duas etapas").
- **Steps:** `LoginForm` and `AuthStepCard` render only their content and fade in when their step appears. `login-page.tsx` wraps every step, the password step included, in the same `AuthScreenLayout`, so the scene and the lit mark stay from step to step.
- **`PowerGridScene`** (`shared/ui`):
  - the prototype's poles, insulators, three cables, and floor, as a static, decorative SVG;
  - a horizon glow and a vignette;
  - two cable pulses (`stroke-dashoffset`), gold and blue.
- **`EnergizedBrandMark`** (features/auth):
  - a 96 px seal with dim and lit layers of the mark, drawn with `BrandMarkPaths`, now exported by `brand-mark.tsx`;
  - the spark fans at the pins and a halo.
- **Motion** (`globals.css`), all `transform`, `opacity`, or `stroke-dashoffset`:
  - the lit layer flickers on at 1.3 s;
  - sparks burst once;
  - the halo powers on, then breathes every 7 s;
  - the feed pulse moves by `translateY`;
  - a light runs once around the card's border.
  - The card has no blur and an almost opaque panel.
- **Pausing:** under `[data-motion="paused"]`, every animation inside pauses. With reduced motion, the pulses are hidden, the mark is lit, and the halo stays still.
- **Tests:**
  - `src/features/auth/__tests__/sign-in-scene.test.tsx`;
  - `src/shared/lib/motion/use-pause-when-hidden.test.tsx`;
  - `login-form.test.tsx`, adapted;
  - 5 new cases in `e2e/visual-identity.spec.ts`.
- **Docs:** `DESIGN.md` covers the sign-in scene, `PowerGridScene`, and the pause hook. The stale hero and glass-for-sign-in lines are gone.

## Resulting behavior

- `/entrar` and its steps show the power grid scene with one card in the center: the mark in its seal, "DistriLux", then the step heading, description, fields, and buttons.
- A pulse runs down the cable. The mark, dim at first, flickers on and stays lit; the halo breathes every 7 s.
- With reduced motion, the mark is lit from the start and nothing moves.
- The `E-mail` field takes focus and typing at once, while the mark is still dim.
- Going from the password step to the code step keeps the scene and the lit mark.
- While the tab is hidden or the scene is off screen, its animations pause, and they resume after.
- Screen readers read the page heading, "DistriLux", and the step, never the drawing.

## Impact

- **Screens:** `/entrar` and every sign-in step. No route, field, button, message, or flow changes. The texts removed are the marketing column and the eyebrows.
- **Components:**
  - new: `PowerGridScene`, `EnergizedBrandMark`, `usePauseWhenHidden`, and `BrandMarkPaths`;
  - changed: `AuthScreenLayout`, `LoginForm`, `AuthStepCard`, and `login-page.tsx`.
  - `Card variant="glass"` is no longer used by the sign-in.
- **API, environment, dependencies:** none.
- **Risk:** low. Timing-based e2e checks that need the mark still dim slow every animation 10× through CDP, so a slow machine does not make them flaky.

## Validations executed

- **Cycle 1 (scene, card, mark, pause hook):**
  - Red: `Tests 7 failed (7)`, plus the pause hook file missing.
  - Green: `Tests 126 passed (126)` on the focused files, then `Tests 806 passed (806)`.
  - Reverse proofs: 10. One was missed at first: an eyebrow added as a second `description` was overridden by the first. Redone as an eyebrow in `AuthStepCard`, it was caught.
- **Cycle 2 (motion):** the keyframes came with cycle 1, so the 4 new e2e checks passed at once (`16 passed`). Their strength is in the reverse proofs, 7 of them, all caught:
  - the mark never lights;
  - the mark starts lit with motion allowed;
  - no reduced-motion rule for the mark;
  - nothing pauses on a hidden tab;
  - pulses on every cable and the floor;
  - the form blocked while animating;
  - the feed pulse animating `top`.
- **Review fixes (`citi-review-change`):**
  - **Findings fixed:**
    - the off-screen pause had no scenario;
    - `design.md` described a pulse halo that does not exist;
    - the mark drawing was duplicated, with a hard-coded slot color;
    - stale `DESIGN.md` lines and the test name.
  - **Observation fixed:** the mark went dark again on the password → code step.
    - Red: the new e2e failed with `Expected: 1, Received: 0`.
    - Green: `Tests 806 passed (806)` and `23 passed` in the visual and 2FA e2e specs.
  - **Reverse proofs:**
    - the scene remounting on a step change was caught;
    - "the sign-in mark draws its own shape" was caught by the new same-drawing test.
    - A proof that changed the shared drawing was dropped as meaningless, because both marks are meant to change together.
- **Manual check:** `vite preview` of the build, in the built-in browser.
  - **Desktop 1280 × 800:** the mark dim at 0.6 s and lit at 4.6 s.
  - **375 px:** the card fits and there is no horizontal overflow.
  - **Infinite animations:** 4.
  - **CPU throttled, 5 s idle (`~/PTA/visual-v2-perf/measure-web.mjs`):**

    | Screen                        | Frame rate | Slow frames | Layouts | Main thread  |
    | ----------------------------- | ---------- | ----------- | ------- | ------------ |
    | `/entrar`, 390 px, CPU 6×     | 60 fps     | 0%          | 0       | 470 ms       |
    | `/entrar`, desktop, CPU 4×    | 60 fps     | 0%          | 0       | 324 ms       |
    | Prototype sign-in, 390 px, 6× | —          | —           | 64      | about 950 ms |

  - **Not checked:** Safari, not available on this Linux machine.
- CI is down; every gate ran locally on 2026-12-11.

### Gates

- `pnpm format:check`: exit 0.
- `pnpm verify`: `Tests 807 passed (807)`; `openspec validate --all --strict` `Totals: 22 passed, 0 failed (22 items)`.
- `pnpm build`: exit 0.
- `pnpm test:coverage`: `Tests 807 passed (807)`; all files `95.75` statements, `88.05` branches, `97.59` functions, `96.44` lines.
- `pnpm test:datetime-timezones`: `Tests 7 passed (7)`.
- `pnpm test:e2e`: `67 passed`.

## Related artifacts

- Proposal: [`openspec/changes/energize-sign-in-screen/proposal.md`](../../openspec/changes/energize-sign-in-screen/proposal.md)
- Specifications: [`auth` delta](../../openspec/changes/energize-sign-in-screen/specs/auth/spec.md), [`design-system` delta](../../openspec/changes/energize-sign-in-screen/specs/design-system/spec.md)
- Design: [`design.md`](../../openspec/changes/energize-sign-in-screen/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/energize-sign-in-screen/tasks.md)
- ADR: [ADR-0002](../adr/0002-visual-identity-v2.md). No new ADR. The change applies decisions already recorded there: the energized mark reserved for the sign-in (decision 3), and the motion budget and pausing (decision 4). It adds no dependency, provider, boundary, or contract.

## Usage

Not applicable: the sign-in flow is the same; only its look and motion change.

## Implementation notes

- **Reusing the pause hook:** the triage and sync deliveries use `usePauseWhenHidden(ref)` on their animated scene and rely on the global `[data-motion="paused"]` rule.
- **Mark drawing:** `BrandMarkPaths` is the single drawing of the mark. Draw new variants with it, never with copied paths.
