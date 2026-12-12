## Why

At the client meeting of 2026-12-11 (about 55 minutes in), Henrique said the Clientes em risco list showed only the reason, without a detailed view of the customer (S3-21, F20). The profile already has the risk card, but it opens only through the customer's name in the list, which nobody noticed, and the card does not show the numbers behind the score.

`pta-api` now answers those numbers on the risk card (`add-customer-risk-factors`, branch `feat/s3-21-risk-detail-api`).

## What Changes

- In the Clientes em risco table, the whole row opens the customer's profile, by click or by Enter on the focused row, and each row gets a "Ver cliente" link next to "Registrar ligação", which keeps opening its dialog without leaving the list.
- The profile's "Risco de perda" card shows, with the reason, the numbers of the calculation: Pontuação, Dias sem comprar, Intervalo médio de compra, Compras em 12 meses, and Queda dos últimos 3 meses with the two amounts compared.
- The card still works against an API that does not answer the numbers yet: it shows what it shows today.

Out of scope / non-goals:

- Any change to the score or its parameters.
- The mobile app.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customer-risk` (from `add-customer-risk-screens`, not yet archived): the list opens the profile from the whole row and "Ver cliente"; the profile's risk card shows the numbers of the calculation.

## Impact

- **Users:** sellers and managers reach the customer's detail from anywhere in the row; sellers, managers, and finance read why a customer is at risk.
- **Code:** `customer-risk` feature (schema, table, risk card, labels) and the risk page; nothing in `src/shared`.
- **API contract:** reads the optional `factors` of `GET /api/v1/customers/{code}/risk`. Deploy the web before the API: the current web refuses unknown fields on that answer.
- **Security:** no new data beyond what the profile shows; the seller still reaches only their portfolio (the list holds only their customers, and the API answers `403` for others).
- **Order of archiving:** `add-customer-risk-screens` must be archived before this change.
