---
title: ADR-0001
status: proposed
date: 2026-12-01
owners: [Luis Miguel]
tags: [design-system, ui, accessibility, tailwind, mobile]
supersedes: null
superseded_by: null
---

# 0001: Adopt an in-repository, token-based dark-first design system on Tailwind CSS, shared with the app at the token level

## Context

The DistriLux portal (`pta-web`) and the sales manager app (`pta-mobile`) show the same operational data — customers, credit limits, receivables, orders, risk alerts, and document triage — to users who switch between web and mobile. Both projects previously lacked a unified visual standard aligned with the DistriLux navigable web portal prototype (`Portal web · navegável`), which establishes a dark navy (`#081428`) and electric gold (`#F2B705`) visual identity paired with `Barlow` and `Barlow Semi Condensed` typography and a rich set of operational UI components.

The forces that shape the choice:

- Both projects already style with Tailwind: Tailwind CSS 4 on the web, NativeWind 4 on Tailwind 3 in the app. Each project is independent and shares no code by import (`pta-api` ADR-003), so the design system cannot be a shared npm package.
- The portal must meet WCAG 2.1 AA: every documented text pair must reach at least `4.5:1`, and control boundaries and keyboard focus indicators must reach at least `3:1`.
- Screens are dense operational workflows (customer directory, customer credit profile, order builder, finance approval queue, commercial dashboard, churn risk, document triage, ERP sync status) that require consistent visual primitives across every feature.
- The bundle stays lean and runtime-free: the web project avoids runtime CSS-in-JS and external font CDNs, and every new dependency is reviewed (`CONTRIBUTING.md`).
- The decision is cross-cutting and expensive to reverse once dozens of screens depend on it.

## Decision

1. **Own the design system in the repository, following the open-code model of shadcn/ui.** The web design system is a set of semantic design tokens plus accessible React primitives that live in `pta-web/src/shared/ui` and are edited like any other code. There is no third-party component library.
2. **Adopt the dark navy and electric gold visual system from the DistriLux portal reference.** The portal and app use a dark-first palette (`color-scheme: dark`): deep navy canvases (`#081428`, `#050C18`), layered navy card/input/elevated surfaces (`#0B1C35`, `#0A1A31`, `#0E213D`, `#12294A`), crisp light inks (`#EAF0F8`, `#FFFFFF`, `#C5D0E0`, `#93A4BD`, `#8FA0B8`), electric gold brand/focus highlights (`#F2B705`), electric blue data accents (`#3D7BE0`, `#9CC0FF`), luminous status pairs (`success`, `warning`, `danger`, `info`), and a paper exception (`#FBFCFD` / `#0F1A2B`) exclusively for embedded document/PDF previews.
3. **Preserve WCAG 2.1 AA contrast while honoring the mockup palette.** Every text color from the reference already passes `>= 4.5:1` on its dark navy surfaces (`5.47:1` to `19.59:1`). Because decorative navy hairlines (`#1F3A5F`, `#2A4A75`) sit below `3:1` on `#0B1C35`, interactive control boundaries (inputs, selects, textareas, secondary buttons) use the mockup's muted steel-blue `#5F7495` (`border-strong`, `3.06:1–3.87:1` across all dark surfaces) and keyboard focus uses solid gold `#F2B705` (`9.38:1–10.12:1`).
4. **Tokens extend Tailwind's standard theme.** Colors, fonts (`Barlow` + `Barlow Semi Condensed` + monospace), and radii (`4 / 6 / 10 / 12 / 14 / 9999 px`) are declared as Tailwind 4 `@theme` variables in `pta-web/src/shared/styles/globals.css`, keeping Tailwind's standard utilities intact (matching `pta-mobile`'s `theme.extend`). Surface recipes (ambient dot-grid canvas, gradient cards, featured KPI glow, glass panel, frosted topbar, animations with `prefers-reduced-motion`) live alongside the tokens in `globals.css`.
5. **Self-host both typefaces on the web.** `pta-web` bundles `@fontsource/barlow` (400, 500, 600, 700) and `@fontsource/barlow-semi-condensed` (500, 600, 700) so display headings, KPI figures, and tabular monetary amounts match the reference without external CDN requests. `@fontsource/barlow-semi-condensed` is a new dependency, reviewed per `CONTRIBUTING.md`: it is needed only for the semi-condensed face used by `PageHeader` titles, `KpiCard` values, `DescriptionList` numeric values, the credit summary figure, and receivable amounts; it is self-hosted exactly like `@fontsource/barlow` (Vite bundles the font files, no CDN request).
6. **`/DESIGN.md` is the single specification** for both clients: token names and hex values, contrast table, typography roles, spacing, radii, elevation, focus/motion rules, component catalog, content formats, and accessibility checklist. A token change starts in `/DESIGN.md` and is applied to both `pta-web` and `pta-mobile`.
7. **Ship the complete core primitive set in `pta-web/src/shared/ui`.** Primitives cover every pattern in the reference mockup: `BrandMark`, `AppShell`, `PageHeader`, `Button`, `Card`, `KpiCard`, `Badge`, `Banner`, `DescriptionList`, `FormField`, `TextField`, `SelectField`, `TextareaField`, `ProgressBar`, `Tabs`, `SegmentedControl`, `Spinner`, `SyncStatus`, `Timeline`, `Dialog`, and `Toast`. Complex future widgets (e.g., comboboxes or popovers) can layer Radix UI primitives when needed.
8. **Accessibility is enforced by tests:** a unit test parses `globals.css` and verifies every documented token pair (`>= 4.5:1` for text, `>= 3:1` for boundaries and focus), component tests verify labels, ARIA attributes, keyboard dismissal, and live regions, and Playwright + axe scans verify rendered screens for WCAG 2.1 A and AA.
9. **Align `pta-mobile` in the same change at the token and primitive level.** `pta-mobile/src/styles/tokens.json`, `app.json` (dark theme and `#081428` splash/icon backdrop), `AppProviders` (`Barlow_700Bold` and dark background sync), and shared mobile components (`Button`, `Badge`, `Card`, `Banner`, `ProgressBar`) adopt the exact same dark navy and gold token vocabulary with React Native primitives and NativeWind.

## Consequences

### Positive

- 100% visual alignment between the DistriLux portal reference mockup, the web application, and the mobile app using one shared token vocabulary.
- WCAG 2.1 AA contrast is guaranteed by construction across 55 documented pairs and breaks the unit test suite immediately on regression.
- Zero runtime CSS-in-JS cost and zero external font CDN calls; both `Barlow` and `Barlow Semi Condensed` are bundled locally.
- Every future feature screen (customers, orders, finance queue, commercial dashboard, churn risk, document triage, admin) can be composed immediately from tested, accessible primitives in `src/shared/ui`.
- Standard Tailwind CSS workflows, utilities, and Prettier class sorting keep working across both web and mobile.

### Negative

- The team owns the code, accessibility, and tests of every primitive in `src/shared/ui` and `pta-mobile/src/shared/components`.
- Tokens exist in two formats (`globals.css` on web, `tokens.json` on mobile) and must be kept synchronized via `/DESIGN.md` and automated token tests.
- Updating `pta-mobile/app.json` (`userInterfaceStyle` and splash background color) requires a new native build for installed mobile binaries (JavaScript-only updates do not change the native splash screen).

## Alternatives considered

### Light theme with corporate blue (`#F5F5F5` / `#4684C0`)

The initial draft before the navigable portal design was delivered. Rejected: it diverged completely from the approved DistriLux navigable portal mockup (dark navy `#081428` + electric gold `#F2B705` + `Barlow Semi Condensed` display numerals + atmospheric cards/KPIs).

### Material UI (MUI), Chakra UI, or Mantine

Complete third-party UI libraries. Rejected: they introduce runtime styling engines or opinionated visual languages that conflict with Tailwind and the bespoke DistriLux navy/gold aesthetic, and do not share a single vocabulary with NativeWind in `pta-mobile`.

### External Google Fonts CDN link

Loading `Barlow` and `Barlow Semi Condensed` from `fonts.googleapis.com` as in the standalone HTML mockup. Rejected: introduces third-party network latency, privacy leakage, and offline/air-gapped test flakiness compared to self-hosted `@fontsource/*` packages.

### Universal UI kits (Tamagui, gluestack-ui)

Shared component code across web and React Native. Rejected: requires replacing Tailwind/NativeWind and introducing a shared package forbidden by the repository structure (`pta-api` ADR-003).

## References

- `/DESIGN.md` — the design system specification
- `openspec/changes/adopt-design-system/` — proposal, specs, design, and tasks
- `docs/changes/adopt-design-system.md` — change summary
- `pta-api/docs/adr/0003-repository-structure-and-erp-gateway.md` — independent projects, no shared code
- WCAG 2.1 success criteria 1.3.1, 1.4.1, 1.4.3, 1.4.11, 2.4.7, 3.1.1, 3.3.2
- shadcn/ui open-code model: https://ui.shadcn.com/docs
- Radix UI primitives: https://www.radix-ui.com/primitives
