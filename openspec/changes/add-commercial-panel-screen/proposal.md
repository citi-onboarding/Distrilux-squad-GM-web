## Why

The manager and the finance team still see "Chega na Sprint 3" on the Painel do comercial. They need the week's invoicing per seller and per state, compared with the week before and navigable to past weeks (US-013), and the customers that are late with how much and for how long, by portfolio, with a way into each customer's profile (US-014). `pta-api` now answers both (`add-commercial-panel-indicators`, S3-05).

## What Changes

- `/painel` becomes the real Painel do comercial for `GERENTE` and `FINANCEIRO`, with two tabs:
  - **Semana**: the week's invoicing (receivables issued, RN-17, the same number as the manager's app), the previous week with the change in percent and in reais, how many customers are late, and the invoicing per seller and per state in two tables; the previous and next week buttons, with the week kept in the address.
  - **Clientes em atraso**: each late customer with the seller, the overdue amount, and the longest delay in days, filtered by portfolio, each linking to the customer's profile.
- The time of the last synchronization of the receivables, the loading and failure states, and the outdated-data warning of customers and receivables.
- Painel do comercial leaves the list of areas that arrive in Sprint 3.

In scope: the screen, its API calls with runtime validation, unit and e2e tests (390 px and WCAG 2.1 A/AA), and the documentation.

Out of scope / non-goals:

- The monthly evolution tab and the high-risk customers card of the prototype (other Sprint 3 tasks).
- The contract notices box of the prototype (Contratos e avisos).
- The list of each late customer's receivables inside the panel: the customer's profile already shows them.
- Any change to the manager's mobile app.

## Capabilities

### New Capabilities

- `commercial-panel`: the weekly invoicing, its comparison and breakdowns, week navigation, and the overdue customers list of the portal.

### Modified Capabilities

- `portal-navigation`: Painel do comercial is no longer an area that arrives in Sprint 3.
- `erp-sync`: the example of a Sprint 3 area without the outdated-data warning moves from Painel do comercial to Contratos e avisos.

## Impact

- **Business:** the manager and finance follow the week and call the late customers from the portal, with the same invoicing number as the app.
- **API contract:** reads `GET /api/v1/indicators/week` (with `semana`) and `GET /api/v1/indicators/overdue` (with `vendedor`) of `pta-api`; both validated with Zod at the feature boundary. The `pta-api` pull request of S3-05 must be deployed with this one.
- **Security:** no new data beyond what these roles already see on Clientes (legal name, code, seller, state, amounts); nothing stored in the browser; the access rules of `/painel` do not change.
- **Documentation:** change summary in `docs/changes/add-commercial-panel-screen.md`.
