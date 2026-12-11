---
change_id: add-supply-contract-screens
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [supply-contracts, contracts, notice-alerts, document-triage]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-supply-contract-screens/
---

# Supply contract screens (S3-08, web)

## Objective

Give the manager the two S3-08 screens on top of the contracts API: "Conferir o cadastro proposto", where the contract the triage read is checked field by field against the PDF and saved only on confirmation (RN-10), and "Contratos e avisos", where every contract shows its notice deadline (end of validity minus notice days, RN-11) and the alerts that ask for action can be marked as handled (US-022). Contratos e avisos leaves the Sprint 3 areas.

## Change made

- New feature `src/features/supply-contracts/`:
  - `api/`: Zod schemas of a contract, of the list (`contracts` and `alerts`), and of the parts of a reopened triage the check uses (status, matched customer, `contract.read.amendments`, `contract.proposal` field by field); the calls `fetchContracts`, `markNoticeHandled`, `fetchContractTriage`, and `registerContract`; the queries. Marking an alert reads the list again; saving reads the list and the triage again.
  - `lib/`: `contract-labels.ts` (calendar day, alert count, "por … em … às …" in America/Recife, situation tones), `contract-form.ts` (the editable form started from the proposal, the checks and their hints, the deadline recomputed as the person types, the volume typed in reais and sent in cents, the body of `POST /api/v1/contracts`, the API's refusal sentence), `contract-paths.ts`.
  - `components/`: `ContractAlerts`, `ContractsTable`, and `ContractCheckForm` (the customer search comes from `src/app` as a slot, so the feature imports no other feature).
- `src/shared/lib/datetime.ts`: `formatCalendarDay`, now shared by the risk labels, the triage labels, and the contract labels; `TextField` accepts `type="date"`.
- `src/app/routes/supply-contracts-page.tsx` (`/contratos`, with the "Contrato N cadastrado." notice after a save) and `contract-check-page.tsx` (`/contratos/conferir/:id`, with the PDF from the triage feature and the customer search slot); `router.tsx` routes both for `GERENTE` only; `portal-sections.ts` drops Contratos e avisos from the Sprint 3 areas.
- Tests: `src/app/supply-contracts-list.test.tsx`, `src/app/supply-contract-check.test.tsx`, fixtures `src/app/testing/contract-fixtures.ts`, the router and Sprint 3 tests updated, `e2e/supply-contracts.spec.ts`, and `e2e/sprint-3-areas.spec.ts` now opening the finance queue.

## Resulting behavior

- `/contratos`: "Contratos e avisos" with the sentence on the order and the deadline, the link "Cadastrar contrato pela triagem" to `/importar`, the box "N avisos pedem ação" (or "1 aviso pede ação") listing each alert with its situation, number, customer, and deadline, and the table Cliente, Contrato ("renova sozinho"), Fim da vigência, Aviso prévio, Data limite de aviso, Situação, Aviso tratado, in the API's order.
- "Marcar como tratado" records the alert and reads the list again; the row then shows "por <nome> em DD/MM/AAAA às HH:MM"; a failure shows "Não foi possível marcar o aviso. Tente novamente." and keeps the alert.
- Empty list: "Nenhum contrato cadastrado."; loading: "Carregando contratos..."; failure: "Não foi possível carregar os contratos." with "Tentar novamente".
- `/contratos/conferir/{id}`: the PDF next to the editable fields prefilled from the proposal; under each field "Do contrato: “excerpt”", "Antes do aditivo: original", or the reason it is missing; an amendment banner when the file has one; "Data limite de aviso" recomputed as the end or the notice days change.
- Customer: the one the triage matched by CNPJ, or "Buscar outro cliente…"; with none matched, "Nenhum cliente encontrado. Busque o cliente:".
- "Confirmar e salvar contrato" is disabled while a hint is shown (number, customer, dates, end not before start, notice days 0 to 365, renewal chosen, volume in reais); saving opens `/contratos` with "Contrato N cadastrado."; a `400`, `404`, `409`, or `422` shows the API's sentence and keeps the fields; another failure shows "Não foi possível salvar o contrato. Tente novamente.". "Descartar" goes back to the triage without saving.
- A registered contract shows "Este contrato já foi cadastrado." with "Ver contratos"; a triage without a contract proposal shows "Este documento não é um contrato."; `404` or `400` shows "Documento não encontrado."; another failure offers "Tentar novamente".
- A seller or finance user who opens either route sees "Você não tem acesso a esta página" with "Ir para o início", and the triage is not read.

## Impact

- **API contract:** uses `GET /api/v1/contracts`, `POST /api/v1/contracts`, `POST /api/v1/contracts/{id}/notice-handled`, `GET /api/v1/documents/{id}`, and `GET /api/v1/documents/{id}/content`, all from `pta-api` pull request #19 (merged); every answer is validated with Zod. No change in the API.
- **Security:** managers only in the web routes, and the API checks the role again; a contract is saved only on the manager's confirmation (RN-10); the PDF is shown from memory as in S3-09.
- **Cost:** no AI call; the check reopens a stored triage.
- **Specification:** new `supply-contracts` (web); `portal-navigation` modified on top of `add-document-triage-screens`.
- **Pull request:** shipped in the same web pull request as S3-09 (#15), so "Conferir o cadastro" of a contract triage now opens this screen.

## Validations executed

Run on `feat/s3-09-document-triage-web` at `aa4b90e` plus this change, on 2026-12-11; CI is down, so every gate ran locally:

- OpenSpec: `openspec validate add-supply-contract-screens --strict` → valid.
- Cycle 1 (Contratos e avisos): Red `Tests 8 failed | 6 passed (14)` (`Unable to find an element with the text: Ordenados pela data limite de aviso mais próxima…`, `Unable to find role="region" and name "2 avisos pedem ação"`). Green `Tests 696 passed (696)`. Refactor (`formatCalendarDay` shared in `src/shared/lib/datetime.ts`) `696 passed`.
- Cycle 2 (check of the proposed registration): Red `Tests 22 failed | 37 passed (59)` (`Unable to find a label with the text of: Aviso prévio (dias)`, `Unable to find role="heading" and name "Conferir o cadastro proposto pelo agente"`). Green `Tests 718 passed (718)`. Refactor (`contract-paths.ts`) `718 passed`.
- Reverse proofs, one defect at a time: 14 in cycle 1 and 23 in cycle 2. Three cycle 1 defects were not caught at first (the singular title did not apply as written; the marked contract and the table order passed because the fixtures made them indistinguishable): the fixtures were changed so the marked alert is not the first one and no table order is alphabetical, and all three are caught now. One cycle 2 defect was not caught: the check of the triage kind was redundant (only a contract triage carries a proposal), so it was removed. One did not apply because Prettier had wrapped the line; it was redone and caught.
- Fixes after the branch review: the "Only the manager" scenario now says what the portal does (the "Você não tem acesso a esta página" page, as in the `auth` spec) and a router test checks the triage is not read; the excerpt, original, and reason under each field, and the hints that keep saving disabled, are linked to their field or button by `aria-describedby` (`TextField` gained `describedBy`); the saved notice is asserted as a status; the risk components import `formatCalendarDay` from `src/shared/lib/datetime.ts` directly. `Tests 720 passed (720)`. Five reverse proofs: the three description links and the route permission caught; the status role was already the `Banner` default for success, so removing it changes nothing.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → typecheck, lint, `Tests 720 passed (720)`, OpenSpec `Totals: 17 passed, 0 failed (17 items)`, `skills:check`.
- `pnpm test:coverage` → `Tests 720 passed (720)`, 97.15% statements, 89.72% branches, 98.08% functions, 97.6% lines.
- `pnpm build` → built.
- `pnpm test:e2e` → `43 passed` (both screens at desktop and 390 px with axe and no horizontal overflow; the Sprint 3 area check moved to the finance queue).
- Manual check on 2026-12-11 in the browser, as the manager, against the local `pta-api` and a local database (the ERP address pointed nowhere, the sync off, no new AI call): the fictional contract triaged in the S3-09 check opened from the list; the PDF, the fields with their excerpts, "Não encontrado no contrato." for the volume, and "Data limite de aviso: 01/12/2026"; with no customer matched, saving stayed disabled with "Escolha o cliente."; a customer chosen by search; saved; `/contratos` showed "Contrato CF-TESTE-001 cadastrado.", "1 aviso pede ação" (Prazo de aviso vencido), and the row; "Marcar como tratado" removed the alert and filled "por Fernanda Cavalcanti em 11/12/2026 às 03:57"; the check reopened showed "Este contrato já foi cadastrado."; the triage list showed the customer and "Contrato cadastrado".

## Related artifacts

- Proposal: [`openspec/changes/add-supply-contract-screens/proposal.md`](../../openspec/changes/add-supply-contract-screens/proposal.md)
- Specifications: [`supply-contracts`](../../openspec/changes/add-supply-contract-screens/specs/supply-contracts/spec.md), [`portal-navigation` delta](../../openspec/changes/add-supply-contract-screens/specs/portal-navigation/spec.md)
- Design: [`design.md`](../../openspec/changes/add-supply-contract-screens/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/add-supply-contract-screens/tasks.md)
- API: `pta-api` change `add-supply-contracts` (pull request #19)
- ADR: [ADR-0001](../adr/0001-design-system.md) (design system). No new ADR: two screens on the existing layering, shared components, and slot pattern, without a new dependency, provider, or way of talking to the API.

## Usage

Sign in as `GERENTE` and open "Contratos e avisos", or open a contract triage in "Triagem de documentos" and choose "Conferir o cadastro".

## Implementation notes

- The form keeps what the person typed as text and converts only when saving; the volume accepts "15000,00" or "15.000,00".
- The deadline on the check page is computed in the browser only to help the person; the API computes the stored one.
- The "Contrato N cadastrado." notice travels in the navigation state, so it shows once after the save and not on a fresh visit.
