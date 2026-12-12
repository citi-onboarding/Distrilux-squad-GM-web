## Why

The DistriLux visual v2 prototype (`~/Dev/visual-v2`, approved by João on 2026-12-11 as version 2.2) gives the portal its official identity: "the DistriLux power grid at night". It brings a new plug-and-bolt logo, the Saira and Manrope typefaces, larger radii, status shown as lit LEDs, and a glowing indicator on the current menu item. João also decided on 2026-12-11 that this is the official version, so the "Ambiente de teste" strip leaves every page.

The prototype adds many animations. Measured under a 6× slower CPU at 390 px, its sign-in screen ran 44 infinite animations and recalculated layout about 13 times per second while idle. This change therefore sets the animation performance rules every later visual v2 delivery must follow, with automated checks.

This is the first of six visual v2 deliveries. Sign-in, customers, triage, sync, and polish follow, and they all depend on it.

## What Changes

- **Typefaces:** Saira (variable) for headings, figures, and uppercase labels; Manrope (variable) for running text. Both are self-hosted, and the Barlow packages are removed.
- **Radii:** the medium, large, and extra-large radius tokens grow (`12`, `16`, and `22 px`).
- **Logo:** the official plug-and-bolt mark in the menu and in the sign-in header, and the seal as the browser tab icon (`/favicon.svg`).
- **Status badges:** every badge shows a lit dot before its text. The meaning stays in the text.
- **Menu:** the current item gets a glowing gold indicator.
- **Test environment strip:** "Ambiente de teste · os dados são de avaliação e podem ser apagados." no longer shows on any page. The build variable `VITE_APP_ENVIRONMENT`, which only drove it, is removed.
- **Animation performance rules:**
  - keyframes animate only `transform` and `opacity`, with `stroke-dashoffset` allowed for SVG strokes;
  - an idle screen triggers no layout;
  - at most 4 infinite animations run on a screen;
  - at most 2 visible surfaces use a backdrop blur;
  - with reduced motion, nothing animates.
  - The loading skeleton now moves by `transform` instead of `background-position`.
- **Documentation:** `DESIGN.md` is updated, and a new ADR supersedes the typography and logo parts of ADR-0001.

Out of scope: the animated sign-in, customer cards and sheet, the triage breaker board, the sync cables, and the panel and order polish, each in its own later change. The mobile app is also out of scope. Behavior, business rules, and the API contract are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: brand mark and tab icon, self-hosted typefaces, lit status badges, animation performance, and reduced motion that stops every animation.
- `portal-navigation`: the test environment strip is removed.

## Impact

- **Screens:** every screen shows the new type, radii, logo, badges, and menu indicator. No text, accessible name, or flow changes, except the removed strip.
- **Security and privacy:** the fonts stay self-hosted, with no request to a font CDN.
- **API contract:** none.
- **Environment:** `VITE_APP_ENVIRONMENT` is no longer read. The value set on Vercel can stay or be removed; it changes nothing.
- **Dependencies:**
  - added: `@fontsource-variable/saira` and `@fontsource-variable/manrope`;
  - removed: `@fontsource/barlow` and `@fontsource/barlow-semi-condensed`.
- **Archive order:** `show-test-environment-and-date` must be archived before this change, which removes its strip requirement.
- **Documentation:** `DESIGN.md`, a new ADR, the README, `.env.example`, and the change summary.
