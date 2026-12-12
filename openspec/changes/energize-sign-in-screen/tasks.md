## 1. SDD

- [x] 1.1 Write the proposal, the `auth` and `design-system` delta specs, and the design
- [x] 1.2 Run `openspec validate energize-sign-in-screen --strict`

## 2. Cycle 1: scene, card, and mark

- [x] 2.1 Red: failing tests for the sr-only page heading and removed marketing texts, the mark and "DistriLux" in every step, the steps without eyebrows, and the pause hook
- [x] 2.2 Green: `PowerGridScene`, `EnergizedBrandMark`, `AuthScreenLayout`, the steps, `usePauseWhenHidden`, and the scene styles
- [x] 2.3 Refactor with every test still green

## 3. Cycle 2: motion

- [x] 3.1 Red: e2e for the mark lighting up, lit with reduced motion, typing at once, and pausing on a hidden tab
- [x] 3.2 Green: power-on, sparks, halo, feed, and border keyframes, and reduced-motion rules
- [x] 3.3 Refactor with every test still green

## 4. Consolidation

- [x] 4.1 Reverse proofs after each Green, recorded in the evidence
- [x] 4.2 Run every gate one at a time
- [x] 4.3 Review with `citi-review-change` and fix the findings (Red first: the mark stays lit between steps)
- [x] 4.4 Local manual check at 390 px and desktop, with the CPU 6× slower
- [x] 4.5 Update `DESIGN.md`; write `docs/changes/energize-sign-in-screen.md` and run the ADR decision
