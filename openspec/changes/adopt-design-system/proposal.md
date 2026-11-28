## Why

The portal and the app have no shared visual language yet: `pta-web` still renders boilerplate pages with ad hoc Tailwind palette classes and an automatic dark mode, and nothing guarantees readable contrast or labelled fields. Every screen built from now on (customer lookup, orders, receivables) would invent its own colors, type, and spacing, so the design system has to be chosen and proven on a real screen before feature work multiplies the cost of changing it.

## What Changes

- Choose the design system for the portal and the app and record the decision in an ADR (`docs/adr/0001-design-system.md`).
- Describe the standard in `DESIGN.md` at the repository root: colors, typography, spacing, radii, focus, components, content formats, and what the app reuses.
- Extend Tailwind CSS 4's `@theme` in `pta-web` with the DistriLux semantic design tokens (light theme only), keeping standard Tailwind utilities intact and removing the boilerplate dark-mode `:root` override so existing and new pages share the AA-verified light palette.
- Add accessible, domain-independent UI primitives to `pta-web` (card, badge, labelled description list, labelled text and select fields).
- Rebuild the prototype customer profile screen ("ficha do cliente") with the design system and Brazilian Portuguese (`pt-BR`) on-screen copy, fed by fictional data until the customer API exists, and align the document language (`<html lang="pt-BR">`) and existing route pages to Brazilian Portuguese.
- Make WCAG 2.1 AA contrast and labelled fields verifiable: an automated contrast check over the token pairs and an automated accessibility scan of the rebuilt screen.

In scope: `pta-web` theme, shared UI primitives, the customer profile prototype screen, its route, updating `index.html` and the existing route pages to the semantic tokens and Brazilian Portuguese on-screen copy, and the documentation above.

Out of scope: fetching customers from `pta-api` (no customer endpoint exists yet), editing customer data (the ERP is the system of record), dark mode, any change to `pta-mobile` code (its alignment with `DESIGN.md` is a separate mobile change), and redesigning screens other than the customer profile.

## Capabilities

### New Capabilities

- `customers`: viewing a customer's profile — identification, status, credit, contact data, last ERP synchronization, and the customer's receivables with filters.
- `design-system`: the visual and accessibility guarantees every screen inherits — minimum contrast of the color tokens and a visible keyboard focus indicator.

### Modified Capabilities

None.

## Impact

- **Business:** the sales, finance, and management users get a consistent, readable portal in Brazilian Portuguese; the customer profile is the first screen in the new standard and the reference for the next ones. The app gets the same foundations once the mobile change lands.
- **Security and privacy:** no secret, endpoint, or credential is added. The prototype uses fictional customer data only; no real customer or personal data is committed.
- **API contract:** none. No request is made to `pta-api` in this change; the screen's data shape anticipates, but does not define, the future customer endpoint.
- **Code:** `index.html`, `src/shared/styles/globals.css`, new `src/shared/ui/*`, new `src/features/customers/*`, `src/app/router.tsx`, and the existing route pages.
- **Dependencies:** adds `@fontsource/barlow` to self-host the Barlow typeface already used by the app, with no request to a third-party font CDN.
- **Documentation:** new `DESIGN.md`, ADR 0001, `AGENTS.md` convention, and the change summary.
