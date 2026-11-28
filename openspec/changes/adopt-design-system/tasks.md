## 1. SDD

- [x] 1.1 Write the proposal, the `customers` and `design-system` delta specs, and the design
- [x] 1.2 Record the design system decision in `docs/adr/0001-design-system.md` and index it
- [x] 1.3 Describe the standard in `/DESIGN.md` (colors, typography, spacing, radii, focus, components, app adoption)
- [x] 1.4 Run `openspec validate adopt-design-system --strict`

## 2. Red

- [x] 2.1 Developer writes the contrast test over the theme tokens (`src/shared/styles/design-tokens.test.ts`) for every documented text pair (≥ 4.5:1) and boundary/focus pair (≥ 3:1)
- [x] 2.2 Developer writes the labelled-field tests for the text and select primitives (`src/shared/ui/*.test.tsx`): accessible name from the visible label and accessible description from the helper text
- [x] 2.3 Developer writes the customer profile tests (`src/features/customers/__tests__/customer-profile.test.tsx`) for every `customers` scenario except the automated scan
- [x] 2.4 Developer adds the prototype route test to `src/app/router.test.tsx`
- [x] 2.5 Developer writes the Playwright + axe test (`e2e/customer-profile.spec.ts`) for the accessibility scan, the English document language, and the visible keyboard focus
- [x] 2.6 Run the new tests and confirm each fails before writing production code

## 3. Green

- [x] 3.1 Extend Tailwind CSS 4 `@theme` in `globals.css` with the design tokens and focus-visible rule (removing the boilerplate dark-mode override while keeping standard Tailwind intact)
- [x] 3.2 Add `@fontsource/barlow` and import its 400, 500, and 600 weights in `main.tsx`
- [x] 3.3 Implement the card, badge, description list, text field, and select field primitives in `src/shared/ui`
- [x] 3.4 Implement the customer types, formatters, receivables filter, fixture, and profile screen in `src/features/customers`
- [x] 3.5 Add the `/prototype/customer-profile` route and update the existing boilerplate pages to use the semantic design tokens
- [x] 3.6 Run the new tests and confirm they pass

## 4. Refactor

- [x] 4.1 Remove duplication between the field primitives and tidy the profile layout without changing behavior
- [x] 4.2 Run the affected tests and confirm they stay green

## 5. Consolidation

- [x] 5.1 Add the design system convention to `AGENTS.md`
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e` (note: local `test:e2e` blocked by missing host `libnspr4.so`; documented in change summary)
- [x] 5.3 Write `docs/changes/adopt-design-system.md` from the template with the real validation output, update the index, and mark ADR 0001's links
- [x] 5.4 Run `openspec validate adopt-design-system --strict`

## 6. Align Screen Copy to Brazilian Portuguese

- [x] 6.1 Update `/DESIGN.md`, `AGENTS.md`, and OpenSpec artifacts (`proposal.md`, `specs/customers/spec.md`, `design.md`) to specify Brazilian Portuguese (`pt-BR`) on-screen copy, Brazilian formats, and `<html lang="pt-BR">`
- [x] 6.2 Red: update component, router, route-error, and E2E tests for Brazilian Portuguese on-screen copy and `<html lang="pt-BR">`, and confirm they fail
- [x] 6.3 Green: update `index.html`, `FormField`, `CustomerProfile`, `ReceivablesSection`, formatters, fixture, and existing route pages to Brazilian Portuguese, and confirm all tests pass
- [x] 6.4 Consolidation: run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:datetime-timezones`, and update `docs/changes/adopt-design-system.md`
