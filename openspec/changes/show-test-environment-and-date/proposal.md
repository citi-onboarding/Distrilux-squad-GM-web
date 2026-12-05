## Why

S2-01 publishes the official test environment that the client asked for in the kick-off, separate from the future production. Two things on screen are not ready for it:

- Nothing tells a visitor that the published portal is the test environment, so the client team could take its data for real data (S2-01 checklist: "Faixa 'Ambiente de teste' visível no portal publicado").
- The top bar of the signed-in screens always shows "Terça-feira, 1 de dezembro de 2026", a fixed text from the prototype.

## What Changes

- New public build variable `VITE_APP_ENVIRONMENT` (`development`, `test`, or `production`; default `development`). Any other value stops the build and the start, like the other `VITE_*` variables.
- When it is `test`, every page (sign-in, portal screens, prototypes, not-found) shows a strip at the top: "Ambiente de teste · os dados são de avaliação e podem ser apagados." In `development` and `production` there is no strip.
- The top bar of the signed-in screens shows today's date in America/Recife (the DistriLux day, `pta-api` ADR-002), for example "Sábado, 5 de dezembro de 2026", instead of the fixed text.

### Out of scope

- The Vercel setup (`vercel.json` with the `/api` rewrite and the route fallback), the deploy workflow, the hosting ADR, and the production steps in the README: the deploy pull request of S2-01, once the Railway address of `pta-api` exists.
- Any change to the sync indicator, the menus, or the sign-in flow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `portal-navigation`: two requirements added, the test environment strip and the date of the top bar.

## Impact

- **Business:** the client team can tell the test environment apart at a glance, and the top bar stops showing a wrong date.
- **Security:** none. `VITE_APP_ENVIRONMENT` is public, like every `VITE_*` value, and holds no secret.
- **API contract:** none. No request changes.
- **Configuration:** one optional build variable with a safe default; `.env.example` documents it, and the Vercel test project sets `VITE_APP_ENVIRONMENT=test`.
