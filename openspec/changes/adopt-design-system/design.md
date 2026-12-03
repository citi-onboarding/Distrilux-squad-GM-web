## Context

The DistriLux portal (`pta-web`, React 19 + Vite + Tailwind CSS 4) and mobile app (`pta-mobile`, Expo SDK 57 + NativeWind 4 on Tailwind 3) share the visual standard documented in `/DESIGN.md`. The approved visual reference (`Portal web · navegável`) establishes a dark-first navy (`#081428`) and electric gold (`#F2B705`) theme with `Barlow` (400–700) for UI text, `Barlow Semi Condensed` (500–700) for display headings and numeric figures, atmospheric dot-grid canvases, subtle blue-highlighted cards, and a full library of operational UI patterns.

The architectural decision is recorded in `docs/adr/0001-design-system.md`. This document describes how the tokens, surface recipes, shared UI primitives, routes, and mobile alignment are implemented.

## Goals / Non-Goals

**Goals:**

- Replace 100% of the draft light-theme tokens in `pta-web` and `pta-mobile` with the dark navy and electric gold palette from the reference portal, verifying all 55 documented pairs against WCAG 2.1 AA in automated tests.
- Self-host both `Barlow` (400/500/600/700) and `Barlow Semi Condensed` (500/600/700) in `pta-web` and load `Barlow` 400/500/600/700 in `pta-mobile`.
- Build the full set of domain-independent, accessible primitives from the reference portal in `pta-web/src/shared/ui` so future features compose directly without inventing styles.
- Rebuild the existing web pages (`HomePage`, `CustomerProfile`, `NotFoundPage`, `RouteErrorPage`) and add `/prototype/design-system` to demonstrate every primitive in Brazilian Portuguese (`pt-BR`).
- Align `pta-mobile`'s `tokens.json`, `app.json`, `AppProviders`, `index.tsx`, and shared components (`Button`, `Badge`, `Card`, `Banner`, `ProgressBar`) to the same tokens.

**Non-Goals:**

- Fetching or caching ERP/customer data from `pta-api`, implementing authentication, or building backend business flows (orders, finance queue, document triage, churn analytics).
- Adding a light/dark theme toggle (dark navy is the single official theme).
- Adding new native dependencies to `pta-mobile`.

## Decisions

### Semantic dark-navy and gold tokens extend Tailwind `@theme` and `tokens.json`

All 42 hex tokens from the reference portal are declared as Tailwind 4 `@theme` variables in `pta-web/src/shared/styles/globals.css` and mirrored in `pta-mobile/src/styles/tokens.json`. Keeping standard Tailwind configuration intact preserves utility ergonomics and Prettier class sorting across both projects.

- **WCAG 1.4.11 control border adaptation:** In the reference mockup, `#2A4A75` is used on inputs and cards (`1.90:1` on `#0B1C35`). Decorative card outlines retain `#1F3A5F` (`border`) and `#2A4A75` (`border-elevated`), while interactive control boundaries (inputs, selects, textareas, secondary buttons) use `#5F7495` (`border-strong`, taken directly from the mockup palette), achieving `3.06:1–3.87:1` across all dark surfaces without altering the navy-slate hue.
- **Placeholder contrast:** Input placeholders use `ink-subtle` (`#8FA0B8`, `6.55:1` on `surface-input`) rather than `#5F7495` (`3.67:1`), guaranteeing WCAG 1.4.3 AA even on rendered placeholder text.
- **Solid gold focus ring:** Keyboard `:focus-visible` uses `2px solid var(--color-brand)` (`#F2B705`, `9.38:1–10.12:1`) with `2px` offset, while inputs also show a soft gold halo (`0 0 0 3px rgba(242,183,5,.18)`).

### Atmospheric surfaces and animations live as semantic CSS classes in `globals.css`

Complex multi-layer backgrounds from the mockup (`.ds-canvas` dual radial glow + 28 px dot grid, `.ds-card` vertical blue sheen + inset highlight + shadow, `.ds-kpi-featured` gold radial corner glow, `.ds-glass` frosted card, `.ds-topbar` sticky blur bar, `.ds-sidebar` deep navy gradient, `.ds-overlay` blurred backdrop, and `@keyframes` for `fade`, `spin`, and `live` ping) are declared in `globals.css` under `@layer components` / `@layer utilities` and guarded by `@media (prefers-reduced-motion: reduce)`. This avoids brittle arbitrary inline Tailwind gradient strings while keeping every primitive clean and composable.

### Complete primitive catalog in `src/shared/ui`

To support 100% of the components shown in `Portal web · navegável` without duplicating code or creating barrel files (`AGENTS.md`), each primitive lives in its own kebab-case file under `pta-web/src/shared/ui/`:

- Layout & chrome: `brand-mark.tsx`, `app-shell.tsx`, `page-header.tsx`
- Surfaces & metrics: `card.tsx`, `kpi-card.tsx`, `description-list.tsx`, `timeline.tsx`
- Feedback & status: `badge.tsx`, `banner.tsx`, `progress-bar.tsx`, `spinner.tsx`, `sync-status.tsx`, `toast.tsx`
- Controls & navigation: `button.tsx`, `form-field.tsx`, `text-field.tsx`, `select-field.tsx`, `textarea-field.tsx`, `tabs.tsx`, `segmented-control.tsx`, `dialog.tsx`

### Self-hosted `Barlow` + `Barlow Semi Condensed`

`pta-web/src/main.tsx` imports Latin weights `400`, `500`, `600`, `700` of `@fontsource/barlow` and `500`, `600`, `700` of `@fontsource/barlow-semi-condensed`. Vite bundles them as local static assets so no external font request is ever made.

### Mobile alignment preserves flat `colors.background` string and existing rules (R1–R7)

`pta-mobile/src/styles/tokens.json` keeps `colors.background` as a string (`"#081428"`) alongside `"background-deep": "#050C18"` so `SystemUI.setBackgroundColorAsync(colors.background)` continues to receive a hex string without changing its contract. `AppProviders` loads `Barlow_400Regular`, `Barlow_500Medium`, `Barlow_600SemiBold`, and `Barlow_700Bold` (all already shipped in `@expo-google-fonts/barlow`).

## Risks / Trade-offs

- [Two token files across web and mobile] → Mitigated by keeping `/DESIGN.md` as the single spec and testing both `pta-web` and `pta-mobile` tokens automatically.
- [Mobile `app.json` splash/theme change] → Requires a new native build for installed mobile binaries; documented explicitly in the proposal and change summary per `pta-mobile/AGENTS.md`.
- [Larger primitive catalog in `src/shared/ui`] → Every primitive is minimal, typed, domain-independent, and covered by unit tests so dead or untested code is prevented.
