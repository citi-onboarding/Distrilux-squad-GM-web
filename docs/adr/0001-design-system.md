---
title: ADR-001
status: proposed
date: 2026-11-27
owners: [Luis Miguel]
tags: [design-system, ui, accessibility, tailwind, mobile]
supersedes: null
superseded_by: null
---

# 0001: Adopt an in-repository, token-based design system on Tailwind CSS, shared with the app at the token level

## Context

The DistriLux portal (`pta-web`) and the sales manager app (`pta-mobile`) show the same data — customers, credit, receivables, orders — to people who switch between both. Neither has a visual standard yet: the web project still carries the boilerplate theme (Arial, an automatic dark mode, raw Tailwind palette classes), and the app has a small token file whose secondary text and brand button pairs fail WCAG AA (4.43:1 and 3.95:1).

The forces that shape the choice:

- Both projects already style with Tailwind: Tailwind CSS 4 on the web, NativeWind 4 on Tailwind 3 in the app. Each project is independent and shares no code by import (`pta-api` ADR-001), so the design system cannot be a shared package.
- The portal must meet WCAG 2.1 AA: minimum contrast and labelled fields are acceptance criteria of the first screen.
- The first screens are dense, data-heavy pages (customer profile, receivables, orders) rather than marketing pages.
- The bundle stays small and runtime-free: the web project avoids runtime CSS-in-JS, and every new dependency is reviewed (`CONTRIBUTING.md`).
- The decision is cross-cutting and expensive to reverse once dozens of screens depend on it.

## Decision

1. **Own the design system in the repository, following the open-code model of shadcn/ui.** The web design system is a set of design tokens plus small, accessible React primitives that live in `pta-web` and are edited like any other code. There is no third-party component library.
2. **Tokens extend Tailwind's standard theme.** Colors, typeface, and radii are declared as Tailwind 4 `@theme` variables in `src/shared/styles/globals.css`, keeping Tailwind's standard configuration intact (matching `pta-mobile`'s `theme.extend`). Components use the semantic token utilities (`bg-surface`, `text-ink-muted`, `border-border-strong`) and the spacing/type steps documented in `/DESIGN.md` by convention and review.
3. **`/DESIGN.md` is the specification** for both clients: token names and hex values, usage rules, typography, spacing, components, content formats, and accessibility rules. A token change starts in `DESIGN.md` and is applied to both projects.
4. **Primitives live in `src/shared/ui`**, are domain-independent, and are accessible by default: a field cannot be rendered without a visible label, and status is always text, never color alone. A primitive is built when the first screen needs it.
5. **Headless primitives only when needed.** When a widget needs complex keyboard and focus behavior (dialog, popover, combobox, menu), its behavior comes from Radix UI primitives, styled with the tokens, added in the change that needs it. Simple elements stay native HTML.
6. **Accessibility is enforced by tests:** a unit test computes the contrast of every documented token pair (text ≥ 4.5:1, input border and focus ≥ 3:1), and every new screen gets a Playwright + axe scan for WCAG 2.1 A and AA.
7. **The app shares the standard at the token level, not the code.** The app uses the same token names and values (NativeWind generates the same class names, such as `text-ink-muted` and `bg-brand-dark`), the same typeface (Barlow), spacing scale, radii, component anatomy, and accessibility rules, implemented with React Native primitives in `pta-mobile`. Aligning the app's `tokens.json` with `DESIGN.md` is a separate mobile change.
8. **Light theme only.** Dark mode is out of scope until it is requested; when added, it must be a second set of token values that passes the same contrast test.

## Consequences

### Positive

- One vocabulary for designers and both clients: a token or component name means the same thing on the portal and in the app.
- WCAG AA contrast is guaranteed by construction for every documented pair and fails the build when a token regresses.
- No runtime styling cost and no new UI dependency; the only addition is the self-hosted Barlow font.
- Components are small, readable, and adapted to the domain's dense screens instead of a generic library's defaults.
- Standard Tailwind CSS workflows, utilities, and the existing Prettier class sorting keep working across both projects without non-standard theme resets.

### Negative

- The team owns the code of every primitive, including its accessibility and tests; there are no upstream fixes.
- Complex widgets cost more to build than with a full component library, even with Radix primitives.
- Tokens are duplicated in two formats (CSS in the web, JSON in the app) and can drift; `DESIGN.md` is the reference and changes must touch both projects.
- Keeping Tailwind's standard palette enabled means adherence to semantic tokens relies on `DESIGN.md`, code review, and the automated accessibility/contrast tests rather than disabling Tailwind's default colors.

## Alternatives considered

### Material UI (MUI)

A complete, accessible library with a Material look. Rejected: it brings a runtime CSS-in-JS engine (Emotion) that competes with Tailwind, a visual language that is not DistriLux's, and no counterpart in the app other than a different library (React Native Paper) with a different API.

### Chakra UI or Mantine

Good accessibility and developer experience, but each has its own styling system that would duplicate Tailwind on the web, and neither runs on React Native, so the app would still need a separate system.

### shadcn/ui generated in full, with its dependency set

The closest fit, and the model this decision follows. Rejected as a wholesale install now: the CLI adds Radix, `class-variance-authority`, `tailwind-merge`, and generated components the first screen does not use. The decision keeps the door open: shadcn/ui components and Radix primitives can be adopted one at a time when a screen needs them.

### Universal UI kits (Tamagui, gluestack-ui)

One component code base for web and React Native. Rejected: they replace the Tailwind setup of both boilerplates, require a shared package that the repository structure forbids, and are a large migration for two small projects.

### No design system (ad hoc Tailwind classes)

The current state. Rejected: it already produced inconsistent colors, an untested dark mode, and failing contrast pairs, and the cost grows with every screen.

## References

- `/DESIGN.md` — the design system specification
- `openspec/changes/adopt-design-system/` — proposal, specs, design, and tasks
- `docs/changes/adopt-design-system.md` — change summary
- `pta-api/docs/adr/0001-repository-structure-and-erp-gateway.md` — independent projects, no shared code
- WCAG 2.1 success criteria 1.3.1, 1.4.1, 1.4.3, 1.4.11, 2.4.7, 3.1.1, 3.3.2
- shadcn/ui open-code model: https://ui.shadcn.com/docs
- Radix UI primitives: https://www.radix-ui.com/primitives
