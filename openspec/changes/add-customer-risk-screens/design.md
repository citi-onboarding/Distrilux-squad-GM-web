## Context

`/risco` renders the "Chega na Sprint 3" state for `VENDEDOR` and `GERENTE`; the customer profile (`customers` feature) renders two "Chega na Sprint 3" blocks in its aside. `pta-api` answers the risk list (with the calculation and its validation), the risk card, the call history, and the call record (`add-customer-risk-and-calls`); see proposal.md for scope.

## Goals / Non-Goals

**Goals:** a `customer-risk` feature with its API calls, schemas, queries, and components; the `/risco` page; the profile composing the risk card and the calls.

**Non-Goals:** the app, editing calls, a shared chart.

## Decisions

1. **One feature, `customer-risk`,** owning the four API calls, the Zod schemas, the queries and the call mutation, the list, the risk card, the call history, and the dialog. Features do not import each other, so `CustomerProfileView` (in `customers`) takes an optional `followUp` slot for its aside, and the profile page in `src/app` fills it with the risk card and the calls card. Without the slot (the design-system prototype), the aside shows only the credit. Alternative rejected: moving the risk into `customers`, which would make it own another capability's API.
2. **The address is the state of the filters** (`carteira`, `segmento`), read and normalized in the page; the query key carries both, so the cached answer of each filter combination is reused.
3. **One mutation refreshes every copy.** After a call is recorded, the queries of the risk list (every filter) and of that customer's calls are invalidated, so the list and the profile show the new last call without a reload.
4. **The dialog keeps its own form state** and only closes on success; a failure keeps the result and the note typed.
5. **Native radio buttons in a fieldset** for the result, with the legend "Resultado da ligação": accessible without a new shared primitive.
6. **The validation sentence is built from numbers only**, in the feature; the "few cases" sentence appears below 10 stopped customers, the threshold the S3-04 design leaves to the screen.

## Risks / Trade-offs

- [The API pull request is not deployed with this one] → the requests answer `404` and the screens show their failure states; both pull requests are linked and the API goes first.
- [A long reason or name on a phone] → the table scrolls inside its own area (shared `DataTable`), checked by the 390 px e2e.

## Migration Plan

Deploy `pta-api` first, then `pta-web`. Rolling back the web restores the "Chega na Sprint 3" state; the API change is additive.
