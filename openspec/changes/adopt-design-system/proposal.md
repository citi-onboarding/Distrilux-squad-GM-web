## Why

The initial light-theme draft of the design system diverged from the approved DistriLux navigable web portal prototype (`Portal web · navegável`), which defines a dark navy (`#081428`) and electric gold (`#F2B705`) identity, `Barlow` + `Barlow Semi Condensed` typography, atmospheric layered surfaces, and a rich catalog of operational UI components. Adapting 100% of the design system now ensures every upcoming screen in both `pta-web` and `pta-mobile` builds on the exact visual language, tokens, and accessible primitives of the portal reference.

## What Changes

- **BREAKING** Replace the light palette (`#F5F5F5` / `#4684C0`) with the complete dark navy (`#081428`, `#050C18`, `#0B1C35`, `#0A1A31`, `#0E213D`, `#12294A`) and electric gold (`#F2B705`) design token system from the portal reference across `/DESIGN.md`, `pta-web`, and `pta-mobile`.
- Update ADR 0001 (`docs/adr/0001-design-system.md`) and `/DESIGN.md` to specify the full palette, 55 WCAG 2.1 AA contrast guarantees, `Barlow` + `Barlow Semi Condensed` typography scale, expanded radius scale (`4 / 6 / 10 / 12 / 14 / 9999 px`), surface recipes, focus/motion rules, and complete component catalog.
- Self-host `@fontsource/barlow` (400, 500, 600, 700) and `@fontsource/barlow-semi-condensed` (500, 600, 700) in `pta-web` with no external font CDN requests.
- Implement the full set of accessible, domain-independent UI primitives from the portal reference in `pta-web/src/shared/ui`: `BrandMark`, `AppShell`, `PageHeader`, `Button`, `Card`, `KpiCard`, `Badge`, `Banner`, `DescriptionList`, `FormField`, `TextField`, `SelectField`, `TextareaField`, `ProgressBar`, `Tabs`, `SegmentedControl`, `Spinner`, `SyncStatus`, `Timeline`, `Dialog`, and `Toast`.
- Rebuild `HomePage`, `CustomerProfile` (`/prototype/customer-profile`), `NotFoundPage`, `RouteErrorPage`, and add a `/prototype/design-system` showcase route in `pta-web` using the new portal shell, dark navy + gold surfaces, credit progress meter, KPI cards, and Brazilian Portuguese (`pt-BR`) copy.
- Align `pta-mobile` (`src/styles/tokens.json`, `app.json`, `AppProviders`, `index.tsx`, and shared components `Button`, `Badge`, `Card`, `Banner`, `ProgressBar`) to the exact same dark navy + electric gold tokens and typography weights.

In scope: `/DESIGN.md`, ADR 0001, `pta-web` theme, self-hosted fonts, complete shared UI primitive catalog, adapted routes (`/` , `/prototype/customer-profile`, `/prototype/design-system`, error and 404 routes), automated contrast/component/route/E2E tests, and `pta-mobile` token/theme/shared-component alignment.

Out of scope: fetching real customer or ERP data from `pta-api`, implementing authentication or backend-driven portal modules (orders, finance queue, document triage, churn model), and editing customer data.

## Capabilities

### New Capabilities

- `customers`: viewing a customer's profile — identification, status, credit summary and utilization, contact data, last ERP synchronization, and the customer's receivables with filters.
- `design-system`: the dark-first visual and accessibility guarantees every screen inherits — WCAG 2.1 AA text and non-text contrast across all documented token pairs, visible keyboard focus, accessible labelled controls, keyboard-accessible overlays/tabs, live status announcements, and reduced-motion support.

### Modified Capabilities

None.

## Impact

- **Business:** Sales, finance, management, and admin teams get a cohesive, high-contrast dark navy and electric gold interface across web and mobile that faithfully matches the approved DistriLux portal prototype.
- **Security and privacy:** No secret, endpoint, or credential is added. Prototype screens use fictional customer data only; fonts are self-hosted with no third-party font CDN requests.
- **API contract:** None. No request is made to `pta-api` in this change.
- **Code:** `/DESIGN.md`, `pta-web/docs/adr/0001-design-system.md`, `pta-web/src/shared/styles/globals.css`, `pta-web/src/shared/ui/*`, `pta-web/src/features/customers/*`, `pta-web/src/app/*`, `pta-web/e2e/*`, and `pta-mobile/src/styles/tokens.json`, `pta-mobile/app.json`, `pta-mobile/src/providers/app-providers.tsx`, `pta-mobile/src/shared/components/*`, `pta-mobile/src/app/index.tsx`.
- **Dependencies:** Adds `@fontsource/barlow-semi-condensed` (`5.3.0`) alongside `@fontsource/barlow` (`5.3.0`) in `pta-web`. No new native dependency is added to `pta-mobile` (`Barlow_700Bold` is already provided by `@expo-google-fonts/barlow`); updating `pta-mobile/app.json` (`userInterfaceStyle` and splash background) requires a new native build for installed mobile binaries.
- **Documentation:** Updated `/DESIGN.md`, ADR 0001, OpenSpec artifacts, and `pta-web/docs/changes/adopt-design-system.md`.
