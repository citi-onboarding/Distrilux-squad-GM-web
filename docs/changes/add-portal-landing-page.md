---
change_id: add-portal-landing-page
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [landing, navigation, visual-v2]
related_adrs: [ADR-0002]
openspec_change: openspec/changes/add-portal-landing-page/
---

# Landing page for the portal

## Objective

Give visitors who open the portal's address a page that says what the portal is for, in the visual v2 identity, before the sign-in.

## Change made

- **`LandingPage`** (`src/app/routes/landing-page.tsx`): the power grid scene (`PowerGridScene`, paused when hidden), a header with `BrandMark` and "Entrar no portal", the eyebrow "Portal DistriLux", the `h1` "Pedidos, crédito e carteira no mesmo lugar.", a short sentence, the gold "Entrar no portal" action, four cards (Triagem de documentos, Clientes e crédito, Sincronização com o ERP, Painel do comercial), and a footer.
- **`RootRedirectRoute`**: a signed-out visitor at `/` now sees `LandingPage` instead of being sent to `/entrar`; a signed-in user still goes to the home of their role.
- **Tests:** `router.test.tsx` (landing, link to `/entrar`), `providers.test.tsx` and `no-environment-strip.test.tsx` (open `/entrar` or expect the landing), `e2e/application.spec.ts` (landing with axe, then the sign-in with axe).

## Resulting behavior

- Opening the portal signed out shows the landing page; "Entrar no portal" (header or main action) opens `/entrar`.
- Opening the portal signed in goes straight to the role's home, as before.
- Direct links to `/entrar` and to protected routes behave as before.

## Impact

- **Navigation:** `/` for signed-out visitors. No other route changes.
- **API, environment, dependencies:** none. The page is static text.
- **Motion:** reuses the sign-in scene, within ADR-0002's budget and pausing rules.
- **Risk:** low.

## Validations executed

- Red: `Tests 1 failed | 40 passed (41)` in `router.test.tsx`.
- Green: `Tests 41 passed (41)`.
- `pnpm format:check`: exit 0.
- `pnpm verify`: `Tests 910 passed (910)`; OpenSpec `Totals: 31 passed, 0 failed (31 items)`.
- `pnpm build`: exit 0.
- `pnpm test:e2e`: first run `1 failed | 98 passed` (the old redirect test), updated; `e2e/application.spec.ts` and `e2e/visual-identity.spec.ts` then `49 passed`.
- Manual: `vite preview` at 1280 × 800.
- **Not run:** the full e2e after the update, coverage, CPU 6× check, review, reverse proofs (time).

## Related artifacts

- Proposal: [`proposal.md`](../../openspec/changes/add-portal-landing-page/proposal.md)
- Specification: [`portal-navigation`](../../openspec/changes/add-portal-landing-page/specs/portal-navigation/spec.md)
- Design: Not applicable (one static page).
- Tasks: [`tasks.md`](../../openspec/changes/add-portal-landing-page/tasks.md)
- ADR: Not applicable. No dependency, provider, boundary, or contract; it follows ADR-0002.

## Usage

Not applicable.

## Implementation notes

Not applicable.
