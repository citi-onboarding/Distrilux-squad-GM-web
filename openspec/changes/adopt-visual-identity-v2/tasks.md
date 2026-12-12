## 1. SDD

- [x] 1.1 Write the proposal, the `design-system` and `portal-navigation` delta specs, and the design
- [x] 1.2 Run `openspec validate adopt-visual-identity-v2 --strict`

## 2. Cycle 1: identity

- [x] 2.1 Red: failing tests for the typefaces in the stylesheet, the new radii, the brand mark (decorative, beside the name) in the menu and on sign-in, the lit dot of the badge, the favicon link, and the strip gone (component, application, and env schema)
- [x] 2.2 Green: fonts and packages, tokens, `BrandMark`, `public/favicon.svg` and `index.html`, `Badge`, `.ds-nav-active`, removal of `EnvironmentStrip` and `VITE_APP_ENVIRONMENT`
- [x] 2.3 Refactor with every test still green

## 3. Cycle 2: animation performance

- [x] 3.1 Red: the keyframes allowlist test (fails on `ds-shimmer`) and `e2e/visual-identity.spec.ts` (idle layout, infinite animations, blurred surfaces, reduced motion, own-origin fonts, favicon, no strip, axe at desktop and 390 px)
- [x] 3.2 Green: the skeleton sheen moved by `transform`, plus anything else the e2e checks reveal
- [x] 3.3 Refactor with every test still green

## 4. Consolidation

- [x] 4.1 Reverse proofs after each Green, recorded in the evidence
- [x] 4.2 Run every gate one at a time
- [x] 4.3 Review with `citi-review-change` and fix the findings
- [x] 4.4 Local manual check: DevTools with the CPU 6× slower at 390 px, the strip gone, logo and favicon; Safari not available locally (recorded)
- [x] 4.5 Update `DESIGN.md`, README, and `.env.example`; write the ADR (after João confirms) and `docs/changes/adopt-visual-identity-v2.md`; PR text
- [ ] 4.6 Archive `show-test-environment-and-date` before this change, because this change removes its "Test environment strip" requirement (each archive with João's confirmation)
