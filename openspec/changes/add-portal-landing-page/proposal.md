## Why

Visitors who open the portal's address land straight on the sign-in, with nothing that says what the portal is for. João asked on 2026-12-11 for a landing page in the visual v2 identity.

## What Changes

- A signed-out visitor at `/` sees a landing page instead of being sent to `/entrar`: the power grid scene, the DistriLux mark, the headline "Pedidos, crédito e carteira no mesmo lugar.", four areas of the portal (triagem de documentos, clientes e crédito, sincronização com o ERP, painel do comercial), and the action "Entrar no portal" to `/entrar`.
- A signed-in user at `/` still goes to the home of their role.
- No new data: the page is static.

## Capabilities

### Modified Capabilities

- `portal-navigation`: what `/` shows to a signed-out visitor.

## Impact

- Web only: `RootRedirectRoute`, a new `LandingPage` route, tests, `DESIGN.md` is unchanged (reuses `PowerGridScene`, `BrandMark`, `Button`-like link styles). No API change.
