---
title: ADR-0002
status: proposed
date: 2026-12-11
owners: [João Godoy]
tags: [design-system, typography, brand, motion, performance, accessibility]
supersedes: null
superseded_by: null
---

# 0002: Visual v2 identity (Saira and Manrope, plug-and-bolt mark) and an animation performance budget

## Context

ADR-0001 adopted a dark navy and electric gold design system in Barlow and Barlow Semi Condensed, with the radius scale 4 / 6 / 10 / 12 / 14 px. `DESIGN.md` drew its `BrandMark` as a lightning bolt on a gold tile. On 2026-12-11 João approved the visual v2 prototype (`~/Dev/visual-v2`, version 2.2, "the DistriLux power grid at night") as the official look of the portal. It keeps the navy and gold but changes:

- the typefaces;
- the radii;
- the brand mark: a plug-and-bolt, with a seal used as the browser tab icon.

The prototype also adds a lot of decorative motion: cables with pulses, a logo that lights up, a triage breaker board, and sync cables. It was measured with headless Chromium, a 6× slower CPU, and a 390 × 844 screen:

- Its sign-in screen ran 44 infinite animations.
- Idle, it performed 64 layouts in 5 seconds and used about 190 ms per second of the main thread.
- Without the infinite animations, the cost dropped to about 77 ms/s.

The scripts and numbers are in `~/PTA/visual-v2-perf/`. The portal's users include sellers on phones, so motion must stay smooth on slow devices.

These choices cross every screen, and the motion rules bind the five later visual v2 deliveries. A change summary alone would lose them.

## Decision

1. **Typefaces** (replaces the typeface part of ADR-0001 decisions 4 and 5):
   - Saira, variable with the width axis, sets headings, figures, and uppercase labels (`--font-display`). It runs at 92% width, as in the prototype (`--font-display--font-variation-settings: "wdth" 92`).
   - Manrope, variable, sets running text (`--font-sans`).
   - Both are self-hosted with `@fontsource-variable/saira` and `@fontsource-variable/manrope`. No font CDN is used.
   - `@fontsource/barlow` and `@fontsource/barlow-semi-condensed` are removed.
2. **Radii** (replaces the radius values of ADR-0001 decision 4): `--radius-md`, `--radius-lg`, and `--radius-xl` become 12, 16, and 22 px.
   - The other radius tokens and every color token are unchanged.
   - Amended on 2026-12-11 (change `match-prototype-palette-and-sign-in`): the color tokens take the prototype's exact palette, brand gold `#F6C21A` included, at João's request; the contrast pairs of ADR-0001 decision 3 are checked again by the token test.
3. **Brand mark:**
   - `BrandMark`, still one of the primitives of ADR-0001 decision 7, draws the plug-and-bolt in the brand token.
   - The mark is always decorative (`aria-hidden`); the name "DistriLux" stays as text.
   - `public/favicon.svg` is the seal.
   - The energized variant, with sparks, is reserved for the sign-in screen.
4. **Animation performance budget, for every screen:**
   - Keyframes change only `transform` and `opacity`, with `stroke-dashoffset` allowed for SVG strokes.
   - An idle screen does no layout work.
   - At most 8 infinite animations run on a screen (amended on 2026-12-11 from 4, a middle ground João chose to bring back more of the prototype's motion).
   - At most 2 visible surfaces use `backdrop-filter`, never list items and never over an animated area. Each turns opaque where blur is unsupported.
   - Decorative infinite animations pause when off screen or when the tab is hidden.
     - The shared status indicators are exempt: the spinner, the skeleton sheen, and the live sync dot.
     - They are small and composited, and the first two last only while something loads.
   - Pointer-following effects run only with a fine pointer and update at most once per frame.
   - Counters use `requestAnimationFrame`, last at most 800 ms, and expose only the final value to assistive technologies.
   - With `prefers-reduced-motion: reduce`, nothing animates.
5. **Enforcement:**
   - A unit test rejects keyframes that change any other property, and blurred surfaces without the opaque fallback.
   - `e2e/visual-identity.spec.ts` checks every screen a delivery touches, in Chromium, at desktop and 390 px:
     - no idle layout (CDP `LayoutCount`, both readings in one session);
     - at most 8 running infinite animations;
     - at most 2 blurred surfaces;
     - nothing running with reduced motion.
   - Each later delivery adds its screens to that spec.
   - Each change summary records a check with a 6× slower CPU at 390 px.
6. **Exception to ADR-0001 decision 6:** the web adopts visual v2 first, and the app follows in its own change. `DESIGN.md` records the gap.

The rest of ADR-0001 stays in force: the palette, contrast, Tailwind tokens, owned primitives, and accessibility tests.

## Consequences

### Positive

- The portal gets the official visual v2 identity without changing any color token, so the existing token test still guarantees WCAG 2.1 AA contrast.
- Tests measure and enforce the motion budget, so the later deliveries cannot bring back the prototype's idle cost. The first delivery's sign-in screen does 0 layouts and uses 48 ms of main thread in 5 idle seconds at a 6× slower CPU.
- The fonts stay self-hosted, keeping the privacy guarantee of ADR-0001.

### Negative

- **Mobile app:** `pta-mobile` keeps Barlow, the old radii, and the bolt tile until its own change, against the one-vocabulary goal of ADR-0001 decisions 6 and 9.
- **Font weight:** the width axis makes the Saira latin file 99 kB instead of 33 kB, loaded once and then cached.
- **Translating the prototype:** some of its effects must be reworked rather than copied: blinking LEDs everywhere, blur on cards, a gradient border spinning with `@property`, and keyframes that move `top` and `left`.
- **Test limits:** the e2e checks use Chromium-only CDP metrics, so Safari is checked by hand.

## Alternatives considered

### Keep Barlow and the bolt tile

Rejected: João approved visual v2 as the official version.

### Adopt the prototype's yellow `#f6c21a` (first decision, reversed on 2026-12-11)

Rejected: it would change the brand token and every contrast pair checked by the token test, for a difference hard to notice.

### Saira without the width axis

The weight-only file is 33 kB, against 99 kB with the width axis. Rejected: the prototype sets headings and figures narrower, and that look is part of the identity.

### Copy the prototype's motion as it is

Rejected by the measurements above: 44 infinite animations and constant layout on the sign-in screen cost too much on slow phones.

### A motion library (Framer Motion, GSAP)

Rejected: CSS and SVG cover every effect. A library would add bundle weight and a runtime for no gain.

## References

- [`openspec/changes/adopt-visual-identity-v2/`](../../openspec/changes/adopt-visual-identity-v2/proposal.md): proposal, specs, design, and tasks
- [`docs/changes/adopt-visual-identity-v2.md`](../changes/adopt-visual-identity-v2.md): change summary, with the measurements
- [`DESIGN.md`](../../DESIGN.md): typography, radii, brand mark, and "Motion performance"
- [ADR-0001](0001-design-system.md)
- Prototype: `~/Dev/visual-v2` (`NOTAS.md`); measurements: `~/PTA/visual-v2-perf/`
