## Why

"Clientes em risco" still shows "Chega na Sprint 3", and the customer profile shows the blocks "Risco de perda" and "Ligações" with the same badge. The manager needs the customers at high and medium risk of every portfolio with who called them, the seller needs those of their own portfolio to call at once, and both record the call in the portal, as Henrique asked at the kick-off (US-027, US-028). `pta-api` now answers the list, the risk card, and the calls (`add-customer-risk-and-calls`, S3-10).

## What Changes

- `/risco` becomes the real Clientes em risco for `GERENTE` (every portfolio, with the "Carteira" and "Segmento" filters) and `VENDEDOR` (only their portfolio): band, reason, last purchase, revenue of 12 months, the last call, and "Registrar ligação" on each customer; the date of the calculation and how the model was validated (S3-04 and S3-10 numbers).
- The customer profile replaces the two "Chega na Sprint 3" blocks with the risk card and the call history, with "Registrar ligação" for sellers of the portfolio and managers.
- A "Registrar ligação" dialog: result (talked to the customer, no answer, asked to call back) and an optional note.
- Clientes em risco leaves the list of areas that arrive in Sprint 3.

In scope: the screens, their API calls with runtime validation, unit and e2e tests (390 px and WCAG 2.1 A/AA), and the documentation.

Out of scope / non-goals:

- The risk in the manager's app (US-016).
- Editing or deleting a recorded call.
- The finance role recording calls (it reads the history on the profile only).

## Capabilities

### New Capabilities

- `customer-risk`: the risk list, the risk card and the call history of the profile, and the call record.

### Modified Capabilities

- `portal-navigation`: Clientes em risco is no longer an area that arrives in Sprint 3 (on top of `add-commercial-panel-screen`, which must be archived first).

## Impact

- **Business:** the manager sees who is at risk and who called; the seller calls and records it at once.
- **API contract:** reads `GET /api/v1/risk`, `GET /api/v1/customers/{code}/risk`, `GET /api/v1/customers/{code}/calls`, and sends `POST /api/v1/customers/{code}/calls` of the `pta-api` pull request of S3-10, which must be deployed first; every answer validated with Zod at the feature boundary.
- **Security:** no new data beyond what these roles see on Clientes; the note is typed by the user and sent only to the API; nothing stored in the browser.
- **Documentation:** change summary in `docs/changes/add-customer-risk-screens.md`.
