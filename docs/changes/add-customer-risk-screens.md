---
change_id: add-customer-risk-screens
date: 2026-12-10
status: in-progress
owners: [Tiago Dias Lins]
tags: [customer-risk, churn, calls, customers]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-customer-risk-screens/
---

# Customer risk screens and call record (S3-10, web)

## Objective

Replace the "Chega na Sprint 3" state of `/risco` and of the profile blocks "Risco de perda" and "Ligações" with the real screens (US-027, US-028): the customers at risk with who called, the risk and the call history on the profile, and the call record Henrique asked for at the kick-off.

## Change made

- New feature `src/features/customer-risk/`:
  - `api/`: Zod schemas of the four `pta-api` answers, the calls (`fetchRiskList`, `fetchCustomerRisk`, `fetchCustomerCalls`, `recordCall`), and the queries with keys carrying the filters and the customer code; the call mutation reads every risk list and that customer's calls again.
  - `lib/risk-labels.ts`: band and result names, the call line and the calculation date in America/Recife, the validation sentence (without the lead-time and simple-rule parts for older calculations), and the few-cases note below 10.
  - `components/`: `RiskTable`, `RecordCallDialog` (native radios in a fieldset, note up to 500 characters), `RiskCard`, `CallHistory`, and `useRecordCallFlow` (dialog and "Ligação registrada." notice shared by both pages).
- `src/features/customers/components/customer-profile-view.tsx`: the two "Chega na Sprint 3" blocks give way to an optional `followUp` slot in the aside.
- `src/app/routes/customer-risk-page.tsx` (new) and `customer-profile-page.tsx`: the risk page with the filters in the address, and the profile composing the risk card and the calls; `router.tsx` routes `/risco`; `portal-sections.ts` drops the risk from the Sprint 3 areas.
- Tests: `risk-labels.test.ts`, `customer-risk.test.tsx`, the profile, Sprint 3, and router tests updated, and `e2e/customer-risk.spec.ts`.

## Resulting behavior

- `/risco` for `GERENTE` (every portfolio, "Carteira" and "Segmento" in the address) and `VENDEDOR` (their portfolio, no filters, no Vendedor column): Cliente (link to the profile), Vendedor, Faixa, Motivo, Última compra, Faturamento 12 meses, Última ligação, and "Registrar ligação" on each row; the date of the calculation, how the model was validated, and the few-cases note.
- "Registrar ligação": result required, optional note; success closes the dialog, says "Ligação registrada.", and updates the list and the profile; a failure keeps the dialog and what was typed.
- Profile: "Risco de perda" with the band, the reason, the last purchase, the revenue of 12 months, and the date of the calculation, or "Sem risco calculado para este cliente."; "Ligações" newest first with the notes, or "Nenhuma ligação registrada."; "Registrar ligação" for sellers and managers, not for finance; each card fails on its own.

## Impact

- **API contract:** needs the `pta-api` pull request of S3-10 (`add-customer-risk-and-calls`) deployed first.
- **Security:** no new data beyond Clientes; the note goes only to the API; nothing stored in the browser.
- **Specification:** new `customer-risk`; `portal-navigation` modified on top of `add-commercial-panel-screen`, which must be archived first.
- **Test environment:** the restore of the test database does not clear the calls yet (see the API change summary).

## Validations executed

Run on `feat/s3-10-customer-risk-web` (cut from `develop` at `06f2f37`) on 2026-12-10:

- OpenSpec: `openspec validate add-customer-risk-screens --strict` → valid (`a48a0c1`).
- Red (`59f2138`): `risk-labels.test.ts` failed on the missing module; `Tests 16 failed | 53 passed (69)` (the risk page and the profile still in "Chega na Sprint 3"); the e2e was left out until the module existed.
- Green (`76d07c8`): `pnpm vitest run src/features/customer-risk src/app` → `Test Files 20 passed (20)`, `Tests 283 passed (283)`; lint clean; `e2e/customer-risk.spec.ts` and `e2e/sprint-3-areas.spec.ts` → `4 passed`.
- Refactor (`a43d0e9`): `useRecordCallFlow` shared by both pages; `Tests 283 passed (283)`, lint clean, e2e `2 passed`.
- Reverse proofs (19, one at a time): the lead time left out, the few-cases threshold, times in UTC, filters not sent, the query key without the segment, the list or the calls not read again, the seller with filters or the Vendedor column, the empty messages swapped, "Registrar" without a result, the failure hidden in the dialog, the dialog kept after success, finance recording calls, card failures hidden, the wrong profile link, a blank last call, `/risco` still in the Sprint 3 area → `19/19 caught`.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → typecheck, lint, `Test Files 56 passed (56)`, `Tests 600 passed (600)`, OpenSpec `Totals: 15 passed, 0 failed (15 items)`, `skills:check`.
- `pnpm test:coverage` → 97.01% statements, 90.74% branches, 97.61% functions, 97.33% lines.
- `pnpm build` → built.
- `pnpm test:e2e` → `37 passed` (the risk list, the dialog, and the profile at desktop and 390 px with axe).
- Manual check on 2026-12-10 in the browser, against the local `pta-api` of S3-10 in Docker with six fictional customers at risk (local database only, removed afterwards): as the manager, the order by band, the calculation and validation sentences, the filters and the address, a call recorded and shown as the last one, and the profile with the risk and the call; as the seller, only her portfolio without filters; as finance, the history without the button; the list and the dialog at 390 px.

## Related artifacts

- Proposal: [`openspec/changes/add-customer-risk-screens/proposal.md`](../../openspec/changes/add-customer-risk-screens/proposal.md)
- Specifications: [`customer-risk`](../../openspec/changes/add-customer-risk-screens/specs/customer-risk/spec.md), [`portal-navigation` delta](../../openspec/changes/add-customer-risk-screens/specs/portal-navigation/spec.md)
- Design: [`design.md`](../../openspec/changes/add-customer-risk-screens/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/add-customer-risk-screens/tasks.md)
- API: `pta-api` change `add-customer-risk-and-calls` (S3-10)
- ADR: [ADR-0001](../adr/0001-design-system.md) (design system). No new ADR: a local, reversible feature on the existing layering, without a new dependency.

## Usage

Sign in as `GERENTE` or `VENDEDOR` and open "Clientes em risco"; `/risco?carteira=<seller>&segmento=<segment>` opens a filtered list for the manager. Every role with Clientes sees the risk and the calls on the profile.

## Implementation notes

- The design-system prototype of the profile passes no `followUp`, so its aside shows only the credit.
- The validation sentence is built only from the numbers the API answers; the few-cases note appears below 10 customers that stopped buying.
