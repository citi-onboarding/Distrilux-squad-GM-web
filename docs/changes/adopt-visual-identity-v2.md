---
change_id: adopt-visual-identity-v2
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [design-system, visual-v2, typography, brand, motion, performance]
related_adrs: [ADR-0001, ADR-0002]
openspec_change: openspec/changes/adopt-visual-identity-v2/
---

# Visual v2 identity and animation performance rules (web, delivery 1 of 6)

## Objective

Bring the official DistriLux visual v2 identity (prototype 2.2, approved by João on 2026-12-11) to the portal. It changes the typefaces, the radii, the logo, and the tab icon, adds lit status badges and a glowing menu indicator, and removes the "Ambiente de teste" strip. It also sets the animation performance rules, with automated checks, that the next five visual v2 deliveries must follow.

## Change made

- **Typefaces:**
  - `@fontsource-variable/saira` (width axis, `wdth.css`) and `@fontsource-variable/manrope` replace `@fontsource/barlow` and `@fontsource/barlow-semi-condensed`.
  - `--font-sans` is Manrope and `--font-display` is Saira.
  - `--font-display--font-variation-settings: "wdth" 92` sets headings and figures at the prototype's 92% width.
- **Radii:** `--radius-md`, `--radius-lg`, and `--radius-xl` go from 10/12/14 to 12/16/22 px.
- **Logo:**
  - `BrandMark` draws the plug-and-bolt mark (view box `0.5 -2 64 64`) in the brand token, decorative (`aria-hidden`), with a static gold glow.
  - `public/favicon.svg` is the seal: the mark on a rounded navy square with a gold border. It is linked from `index.html`.
- **Badge:** a 6 px lit dot in `currentColor`, with a static glow, before the text. It carries `aria-hidden` and `data-led`.
- **Menu:** `.ds-nav-active::before` draws a static 3 px gold bar with a glow on the current item.
- **Strip removed:**
  - `EnvironmentStrip`, its two test files, and its place in `AppProviders` are gone.
  - `VITE_APP_ENVIRONMENT` is gone from the env schema, `env.ts`, `.env.example`, the README, and the boilerplate guide.
- **Motion:**
  - The skeleton sheen is now an `::after` layer moved by `translateX`; it used to move `background-position`.
  - `.ds-glass`, `.ds-topbar`, and `.ds-overlay` get an opaque fallback under `@supports not (backdrop-filter: blur(1px))`.
- **Design system showcase:** it now names Saira and Manrope.
- **Tests:**
  - `design-tokens.test.ts` gains the typeface, radius, and width checks, plus:
    - a keyframes allowlist (only `transform`, `opacity`, `stroke-dashoffset`);
    - a check that every blurred surface has its fallback.
  - New unit tests:
    - `src/shared/ui/brand-mark.test.tsx`;
    - `src/shared/ui/badge.test.tsx`;
    - `src/app/tab-icon.test.ts`;
    - `src/app/no-environment-strip.test.tsx`.
  - The env tests check that the old variable is ignored.
  - New `e2e/visual-identity.spec.ts`, run on `/entrar` and `/clientes`:
    - idle layout, infinite animations, and blurred surfaces, at desktop and 390 px;
    - nothing animates with reduced motion;
    - the decorative mark beside the name, the favicon, no strip, and own-origin fonts;
    - axe at desktop and 390 px.
- **Docs:** `DESIGN.md` covers the typography, the radius scale, the mark, the badge, the menu, and a new "Motion performance" section. ADR-0002 records the decisions.

## Resulting behavior

- Every screen uses Saira for headings and figures and Manrope for text, with larger rounded corners.
- The menu, the narrow-screen header, and the sign-in header show the plug-and-bolt mark next to "DistriLux". The browser tab shows the DistriLux seal.
- Every status badge shows a lit dot in its color before the status text. Screen readers read only the text.
- The current menu item has a glowing gold bar on its left edge.
- No page shows "Ambiente de teste · os dados são de avaliação e podem ser apagados.", whatever the build sets.
- An idle screen does no layout work. At most 4 infinite animations run per screen, and at most 2 visible surfaces are blurred. With reduced motion, nothing animates.
- Where backdrop blur is unsupported, the sign-in card, the top bar, and the modal veil turn opaque.

## Impact

- **Screens and components:** every screen changes look (type, radii, logo, badges, menu indicator). No text, accessible name, route, or flow changes, except the removed strip.
- **Environment:** `VITE_APP_ENVIRONMENT` is no longer read. A value still set on Vercel has no effect and can be removed.
- **Dependencies:**
  - added: `@fontsource-variable/saira` 5.3.1 and `@fontsource-variable/manrope` 5.3.2;
  - removed: `@fontsource/barlow` and `@fontsource/barlow-semi-condensed`.
  - The browser loads only the latin files of each face: Manrope 24.5 kB and Saira 98.9 kB, all from the portal's own origin.
- **API, routes, and security:** no change to the API contract or to any route. The fonts stay self-hosted.
- **Mobile:** `pta-mobile` keeps Barlow, the old radii, and the bolt square until its own change (ADR-0002, negative consequences).
- **Archive order:** `show-test-environment-and-date` must be archived before this change, which removes its "Test environment strip" requirement (task 4.6).
- **Risk:** low. Text widths changed with the new faces; the e2e and axe runs at 390 px and at desktop found no overflow and no contrast violation.

## Validations executed

- **Cycle 1 (identity and strip):**
  - Red: `Tests 15 failed | 57 passed (72)`.
  - Green: `Tests 72 passed (72)` on the focused files, then `Tests 783 passed (783)` on the full suite.
  - Refactor (dead `.ds-brand-glow` class removed, glyph made private): `Tests 783 passed (783)`.
  - Reverse proofs: 11 defects, 10 caught at first.
    - The seal drawn in the prototype's `#f6c21a` was missed. The test now checks the seal uses only the official colors, and the proof was caught.
- **Cycle 2 (animation performance):**
  - Red: the keyframes allowlist failed on `ds-shimmer` (`background-position`), with `Tests 1 failed | 61 passed (62)`.
  - The e2e checks passed at once, because the current screens already met the budget. Reverse proofs show their strength.
  - Green: `Tests 788 passed (788)` and `10 passed` in `e2e/visual-identity.spec.ts`.
  - Reverse proofs: 8 defects. Two unit proofs were caught. Of six e2e proofs, three were caught at first and three were missed:
    - "Many infinite animations in the menu" was missed because the idle check ran only at 390 px, where the menu is hidden. The check now also runs at desktop, and the proof was caught.
    - "An idle screen recalculates layout" exposed a defect in the test itself. CDP counts layouts from `Performance.enable` on each session, and the helper opened a new session for each reading, so it always measured 0. Both readings now share one session, and the proof was caught.
    - "Blur on every card" hit no element, since `/clientes` has no `.ds-card`. The mock now lists 3 customers, and the proof "blur on the list rows" was caught.
- **Review fixes (`citi-review-change`):**
  - Fixes:
    - the showcase still said Barlow;
    - the blur surfaces had no fallback;
    - the brand check was not tied to the menu;
    - the 92% width of the prototype was missing;
    - the tab icon test moved to `src/app`;
    - the archive order became task 4.6.
  - Red: `Tests 3 failed | 104 passed (107)`.
  - Green: `Tests 790 passed (790)` and `12 passed` in the e2e spec.
  - Reverse proofs: 5 defects, all caught:
    - top bar without fallback;
    - no 92% width;
    - showcase says Barlow;
    - no favicon;
    - menu without the subtitle.
- **Gates:**
  - `pnpm format:check`: exit 0.
  - `pnpm verify`: `Tests 790 passed (790)`; `openspec validate --all --strict` `Totals: 21 passed, 0 failed (21 items)`.
  - `pnpm build`: exit 0.
  - `pnpm test:coverage`: `Tests 790 passed (790)`; all files `95.74` statements, `88.13` branches, `97.55` functions, `96.38` lines. The changed source files are at 100% statements. The totals moved since S3-14 because `develop` gained the admin users and S3-16 screens.
  - `pnpm test:datetime-timezones`: `Tests 7 passed (7)`.
  - `pnpm test:e2e`: `62 passed`.
- **Manual check:** built-in browser on `vite preview` of the build.
  - **Sign-in:** desktop and 375 px, with the new mark, Saira at `"wdth" 92`, Manrope, the `/favicon.svg` link, no strip, and no horizontal overflow. Only the latin font files loaded.
  - **Design system showcase:** the menu bar glows on the current item, and the badges show the lit dot.
  - **CPU throttled, 5 s idle (`~/PTA/visual-v2-perf/measure-web.mjs`):** 6× slower at 390 px, 4× at desktop.

    | Screen                         | Frame rate | Slow frames | Layouts | Main thread  | Infinite animations |
    | ------------------------------ | ---------- | ----------- | ------- | ------------ | ------------------- |
    | `/entrar`, 390 px              | 60 fps     | 0%          | 0       | 48 ms        | 0                   |
    | `/entrar`, desktop             | 60 fps     | 0%          | 0       | 43 ms        | 0                   |
    | Showcase, 390 px               | 60 fps     | 0%          | 0       | 374 ms       | 3                   |
    | Showcase, desktop              | 60 fps     | 0%          | 0       | 430 ms       | 3                   |
    | Prototype sign-in (comparison) | —          | —           | 64      | about 950 ms | 44                  |

    The showcase shows two spinners and the live sync dot at once, so it recalculates style on each frame, but it does no layout.

  - **Not checked:** Safari, which is not available on this Linux machine.
- CI is down; every gate above ran locally on 2026-12-11.

## Related artifacts

- Proposal: [`openspec/changes/adopt-visual-identity-v2/proposal.md`](../../openspec/changes/adopt-visual-identity-v2/proposal.md)
- Specifications: [`design-system` delta](../../openspec/changes/adopt-visual-identity-v2/specs/design-system/spec.md), [`portal-navigation` delta](../../openspec/changes/adopt-visual-identity-v2/specs/portal-navigation/spec.md)
- Design: [`design.md`](../../openspec/changes/adopt-visual-identity-v2/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/adopt-visual-identity-v2/tasks.md)
- ADRs:
  - [ADR-0002](../adr/0002-visual-identity-v2.md), new. The change replaces the typefaces and the mark of ADR-0001 and sets a motion budget that binds every later screen. These are durable, cross-cutting design-system decisions, so they need an ADR rather than a change summary alone.
  - [ADR-0001](../adr/0001-design-system.md) is partly superseded: its typography and brand-mark decisions.
- Prototype: `~/Dev/visual-v2` (version 2.2). Measurements: `~/PTA/visual-v2-perf/`.

## Usage

Not applicable: the change has no new screen or action. Every existing screen shows the new look.

## Implementation notes

- **Rules for the next deliveries:** each one adds its screens to `e2e/visual-identity.spec.ts` and records the 6× CPU check in its change summary.
- **Measuring idle layout:** use one CDP session per measurement. A new session restarts the counters.
- **Animations on SVG elements:** the spinners are CSS boxes. A `transform` animation on an element inside an SVG runs on the main thread, so prefer `stroke-dashoffset` or a wrapping HTML element for the cable effects of later deliveries.
