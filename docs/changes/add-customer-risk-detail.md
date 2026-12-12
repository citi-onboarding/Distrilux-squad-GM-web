---
change_id: add-customer-risk-detail
date: 2026-12-11
status: in-progress
owners: [Tiago Dias Lins]
tags: [customer-risk, customers]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-customer-risk-detail/
---

# Opening the customer from the risk list, and the numbers of the calculation (S3-21, web)

## Objective

At the client meeting of 2026-12-11 (about 55 minutes in), Henrique said the Clientes em risco list showed only the reason, without a detailed view of the customer (S3-21, F20). The profile already had the risk card, but it opened only through the customer's name, which nobody noticed, and the card did not show the numbers behind the score.

## Change made

- `src/features/customer-risk/api/customer-risk-schemas.ts`: the profile's risk answer accepts an optional `factors` (days without buying, average interval, purchases, the two 3-month amounts, the drop from 0 to 1). The list stays strict.
- `lib/risk-labels.ts`: `formatScore` ("2,60"), `formatDaysWithoutBuying` ("75 dias", "1 dia"), `formatPurchaseInterval` ("a cada 31 dias", rounded as the reason sentence does, or "Menos de 2 datas de compra em 12 meses"), and `formatRevenueDrop` ("75%", or "Sem queda").
- `components/risk-card.tsx`: when `factors` comes, the card shows a description list under the reason: Pontuação, Dias sem comprar, Intervalo médio de compra, Compras em 12 meses, and Queda dos últimos 3 meses, with "R$ X contra R$ Y nos 3 meses anteriores".
- `components/risk-table.tsx`:
  - the whole row opens the profile through `DataTable`'s `onRowClick`, named "Abrir a ficha de <legal name>";
  - the "Ações" column gets a "Ver cliente" link (named "Ver cliente <legal name>") next to "Registrar ligação";
  - the name link, "Ver cliente", and "Registrar ligação" stop the click and the key at themselves.
- `src/app/routes/customer-risk-page.tsx`: passes `onOpenCustomer`, which navigates to the profile.
- Tests: `risk-labels.test.ts` and `customer-risk.test.tsx` (the list header "Ação" became "Ações"); `e2e/customer-risk.spec.ts` reaches the profile through "Ver cliente" and checks the numbers.

## Resulting behavior

- In Clientes em risco, a click anywhere on a row, or Enter on a focused row, opens `/clientes/<code>`.
- "Ver cliente" opens the profile by click or keyboard.
- "Registrar ligação" opens its dialog and stays on `/risco`.
- The profile's "Risco de perda" card shows the numbers of the calculation to the seller (own portfolio), the manager, and finance.
- Against an API that does not answer `factors`, the card shows what it showed before.

## Impact

- **API contract:** reads the optional `factors` of `GET /api/v1/customers/{code}/risk` (`pta-api` `add-customer-risk-factors`). **Deploy this web before that API.** The previous web validates the answer as a strict object and refuses the new field.
- **Security:** no new data beyond the profile's. The seller's list holds only their portfolio, and the API answers `403` to another one.
- **Shared code:** nothing in `src/shared` changed, because S3-17 restyles it the same day. The "Ver cliente" link copies the classes of the small secondary button. Unify them once the new look is in.
- **Specification:** modifies `customer-risk` of `add-customer-risk-screens`, which must be archived first.

## Validations executed

Run on `feat/s3-21-risk-detail-web` (cut from `develop` at `5153915`) on 2026-12-11:

- OpenSpec: `openspec validate add-customer-risk-detail --strict` → valid (`d0b128b`).
- Red (`bb1c4d7`): 12 failed. The four labels were not exported, the row did not open the profile (click and Enter), there was no "Ver cliente", and the card had no numbers for any role. "Registrar ligação stays on the list" and "the card without the numbers" passed by design: they guard today's behavior against the row click.
- Green (`de7f810`): `Test Files 3 passed (3)`, `Tests 55 passed (55)`; lint clean. The list test's header expectation "Ação" became "Ações", since the column now holds two actions.
- Refactor: nothing to tidy without touching `src/shared` (see Impact).
- Playwright + axe (`355093b`): `/risco`, the dialog, "Ver cliente" to the profile, and the numbers, at 1280 px and 390 px → `2 passed`.
- Reverse proofs (13): the row does not open or opens another customer; "Ver cliente" without its name; the click and the key of "Registrar ligação" reach the row; the score with one decimal; "1 dias"; the interval not rounded; a zero interval shown as a pace; a drop that rounds to 0% shown; the numbers hidden; the comparison amounts swapped; `factors` required → `13/13 caught`.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → `Test Files 71 passed (71)`, `Tests 800 passed (800)`, OpenSpec `Totals: 21 passed, 0 failed (21 items)`.
- `pnpm test:coverage` → 95.76% statements, 88.21% branches, 97.57% functions, 96.4% lines.
- `pnpm build` → built; `pnpm test:e2e` → `50 passed`.
- Manual check in the browser on 2026-12-11, against `pta-api` `feat/s3-21-risk-detail-api` in Docker. The local database had no synchronized customers, so the fictional seed of S3-10 (C9101 to C9106) was loaded and removed afterwards. Results:
  - the manager opened the profile by clicking the reason, by Tab and Enter on a row, and by "Ver cliente", and "Registrar ligação" stayed on the list;
  - the seller Patrícia Lins saw only her three customers, opened one, and was refused another portfolio's profile;
  - finance read the numbers on a profile.

  All confirmed by the task owner.

## Related artifacts

- Proposal: [`openspec/changes/add-customer-risk-detail/proposal.md`](../../openspec/changes/add-customer-risk-detail/proposal.md)
- Specification: [`customer-risk` delta](../../openspec/changes/add-customer-risk-detail/specs/customer-risk/spec.md)
- Design: [`design.md`](../../openspec/changes/add-customer-risk-detail/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/add-customer-risk-detail/tasks.md)
- Screens of S3-10: [`add-customer-risk-screens.md`](add-customer-risk-screens.md)
- API: `pta-api` change `add-customer-risk-factors` (S3-21)
- ADR: [ADR-0001](../adr/0001-design-system.md). No new ADR: a local change to one feature.

## Usage

Clientes em risco (`/risco`) for sellers and managers; the customer profile (`/clientes/<code>`) for sellers, managers, and finance.

## Implementation notes

- Henrique will say later which profile he could not find the detail in. All three were checked.
- The score's thresholds (médio from 1.5, alto from 2.5 or 90 days) are not shown. The reason sentence already explains a lost customer.
