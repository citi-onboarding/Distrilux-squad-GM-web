---
change_id: add-document-triage-screens
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [document-triage, documents, orders, contracts, ai-agent]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-document-triage-screens/
---

# Document triage screens (S3-09, web)

## Objective

Replace the "Chega na Sprint 3" state of `/importar` with the real Triagem de documentos: a seller or a manager sends a customer's PDF, sees it next to what the agent read, and decides what happens (a draft order, a contract registration, a forward), with nothing saved without their confirmation (RN-10).

## Change made

- Shared API client (`src/shared/lib/api/create-client.ts`): a `Blob` or `ArrayBuffer` body is sent as is with the caller's content type, and `requestBlob` reads a binary answer (the PDF) with the same session, timeout, and unauthorized handling as JSON requests.
- New feature `src/features/document-triage/`:
  - `api/`: Zod schemas of every document answer (triage, list, draft, forward; the contract proposal field by field; the refusal's `detail` and the draft's `409` with its open or drafted order), the calls (`uploadDocument` with a 120 s timeout, `fetchTriageList`, `fetchTriage`, `fetchTriagePdf`, `createDraft`, `forwardDocument`), and the queries; a draft or a forward reads the triage and the list again (`refreshTriage`), an upload reads the list again.
  - `lib/`: kind, step, and step-result labels (`stepResult`: the kind read in Portuguese, "Nada encontrado" for `none`), the upload checks and refusals, the review of the proposed draft, the draft refusals (`409` open draft, `403` other portfolio), the paths.
  - `components/`: `UploadArea` (drag or choose), `PdfPanel`, `TriageResult`, `CustomerChoice`, `OrderLinesTable`, `DraftReviewList`, `OrderDraftPanel` (with the open-draft dialog), `ContractActions`, `OtherDocumentActions`, `AgentSteps`, `TriageList`.
- `src/shared/lib/datetime.ts`: `recifeDayAndTime`, now shared by the risk labels and the triage list.
- `src/app/routes/document-triage-page.tsx` (upload and recent triages), `triage-result-page.tsx` (result, filling the order, contract, and other slots), `triage-searches.tsx` (the customer and product searches composed from the customers and orders features); `router.tsx` routes `/importar` and `/importar/:id` for `VENDEDOR` and `GERENTE`; `portal-sections.ts` drops the triage from the Sprint 3 areas.
- Tests: `document-triage.test.tsx`, `document-triage-draft.test.tsx`, `document-triage-list.test.tsx`, `document-triage-actions.test.tsx`, the feature unit tests, the client, router, and Sprint 3 tests updated, and `e2e/document-triage.spec.ts`.

## Resulting behavior

- `/importar`: drag or choose a PDF up to 10 MB; another file or a larger one is refused before any call; while the agent reads, "O agente está lendo o documento e consultando o portal…"; the API's sentence for `400`, `413`, `415`, and `429`, a general one otherwise (also when the network fails); success opens `/importar/{id}`.
- "Triagens recentes": Documento (link to the result), Enviado em (America/Recife), Enviado por (manager only), Tipo, Cliente (the customer the person chose, else the one the agent found, else "—"), and Situação; empty, loading, and failure states.
- `/importar/{id}`: the PDF next to the result (stacked on small screens), the kind and reason, the status, the alerts with the sentence that the portal follows no instruction of a document, and "Passos do agente · N" in Portuguese.
- Order: the lines read with their product and situation; the customer found by CNPJ, a choice among candidates, or a search in the portfolio; each marked line needs a whole quantity and "Conferido", a line without a product needs a product (then a whole quantity and "Conferido", since the printed quantity may be in another unit) or "Remover"; "Criar rascunho" is enabled only then and says what is missing. Success shows "Rascunho criado: pedido N" with "Abrir o rascunho". An open draft opens a dialog with "Ver o rascunho", "Acrescentar ao pedido", "Substituir os itens", and "Cancelar". A `422` or `400` shows the API's sentence. Another portfolio shows "Esse cliente é de outra carteira. Escolha um cliente da sua carteira." (RN-08).
- Contract: "Proposta do agente: cadastrar o contrato N" with start, end, notice days, and notice deadline; the manager gets "Conferir o cadastro" (`/contratos/conferir/{id}`, the S3-08 web screen), the seller "Quem cadastra contratos é a gerente comercial." and "Encaminhar para a gerente".
- Other document: "Resumo" with its points, the agent's suggestion, the choice between "Financeiro" and "Gerente comercial" (the suggestion checked), "Encaminhar", and the new status; a failure says "Não foi possível encaminhar. Tente novamente."
- Illegible file: a clear message, "Enviar outro documento", and "Montar pedido manualmente".
- A triage not found or a malformed address (`404` or `400`): "Documento não encontrado." with a link back; another failure offers "Tentar novamente".

## Impact

- **API contract:** needs the `pta-api` pull request #19 (S3-08 and the S3-09 reads, including the chosen customer in the list) deployed first.
- **Security:** the PDF is read through the session and shown from a `blob:` address, never stored by the browser; the portfolio rule stays in the API (RN-08); text written inside a document is shown as text only; nothing is saved without the person's confirmation.
- **Cost:** each upload is one paid AI call in the API; the screens add no other call.
- **Specification:** new `document-triage`; `portal-navigation` modified on top of `add-customer-risk-screens`, which must be archived first.
- **S3-08 screens in the same pull request:** "Conferir o cadastro" opens the S3-08 web screen (`add-supply-contract-screens`), shipped in this same pull request.

## Validations executed

Run on `feat/s3-09-document-triage-web` (cut from `develop` at `7f922bb`) on 2026-12-11; CI is down, so every gate ran locally:

- OpenSpec: `openspec validate add-document-triage-screens --strict` → valid.
- Cycle 1 (client, upload, result): Red `Tests 17 failed | 9 passed (26)` (`Failed to resolve import "./triage-labels"`, `expected '{}' to be Blob`, upload area missing). Green `Tests 626 passed (626)`. Refactor `626 passed`.
- Cycle 2 (order to draft): Red `Tests 16 failed | 25 passed (41)`. Green `Tests 643 passed (643)`. Refactor `644 passed`.
- Cycle 3 (recent triages): Red `Tests 6 failed | 45 passed (51)` (`Unable to find role "table" "Triagens recentes"`, `formatSentAt is not a function`). Green `652 passed`. Refactor (`recifeDayAndTime` shared with the risk labels) `652 passed`.
- Cycle 4 (contract and other document): Red `Tests 6 failed (6)`. Green `658 passed`. Refactor (`refreshTriage`) `658 passed`.
- Fix after the manual check (steps in Portuguese): Red `Tests 8 failed | 24 passed (32)` (`stepResult is not a function`). Green `666 passed`.
- Fixes after the branch review: the spec now says what the code does for a line whose product was chosen and for a `400`; three tests added for behavior that already existed (`400` on the triage, `400` on the draft, a network failure), so they passed at once and were proved by reverse proofs; the `409` and `detail` bodies read with Zod (`problemSchema`, `draftConflictSchema`) under the existing tests, `Tests 671 passed (671)`. Six reverse proofs, all caught.
- Drop tests (written after the behavior existed): `Tests 16 passed (16)` for the screen file; proved by three deliberate defects.
- Reverse proofs, one defect at a time: 17 in cycle 1, 20 in cycle 2, 10 in cycle 3, 11 in cycle 4, 4 for the step results, 3 for the drop, 6 for the review fixes. Three were not caught at first: a redundant customer condition for the illegible file (removed), the 120 s upload timeout (unit test added), and an unchecked review line (test added); every one is caught now. Two did not apply at first because Prettier had wrapped the line and one was written wrong; each was redone on the current text and caught.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → typecheck, lint, `Tests 671 passed (671)`, OpenSpec `Totals: 16 passed, 0 failed (16 items)`, `skills:check`.
- `pnpm test:coverage` → `Tests 671 passed (671)`, 97.12% statements, 90.19% branches, 97.86% functions, 97.5% lines. In a first run one Sprint 2 test (`draft-order-screen.test.tsx`, "leaves to the customer profile and shows the same draft when opened again") failed once and passed in the next four runs.
- `pnpm build` → built.
- `pnpm test:e2e` → `39 passed` (the list, an order to review, the open-draft dialog, and another document at desktop and 390 px with axe; removing the quantity label made axe report `label`).
- Manual check on 2026-12-11 in the browser, against the local `pta-api` of PR #19 and a local database (the ERP address pointed nowhere and the sync off), with three fictional PDFs and three real AI calls: as a seller, an order read with three lines and the credit alert, the customer chosen by search, a line reviewed and one removed, draft order 2 created with two items; a bank slip summarized and forwarded to finance; a contract proposed with its dates and forwarded to the manager; the list with the three statuses. It found the two fixes recorded above (the customer the person chose in the list, in the API; the step results in Portuguese). The manager's "Conferir o cadastro" was checked by hand afterwards with the S3-08 screens (`add-supply-contract-screens.md`).

## Related artifacts

- Proposal: [`openspec/changes/add-document-triage-screens/proposal.md`](../../openspec/changes/add-document-triage-screens/proposal.md)
- Specifications: [`document-triage`](../../openspec/changes/add-document-triage-screens/specs/document-triage/spec.md), [`portal-navigation` delta](../../openspec/changes/add-document-triage-screens/specs/portal-navigation/spec.md)
- Design: [`design.md`](../../openspec/changes/add-document-triage-screens/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/add-document-triage-screens/tasks.md)
- API: `pta-api` changes `add-document-triage`, `add-document-draft`, `add-supply-contracts`, and `add-document-triage-list` (pull request #19)
- ADR: [ADR-0001](../adr/0001-design-system.md) (design system). No new ADR: a feature on the existing layering and shared components, without a new dependency; the binary body and answer extend the shared client's existing contract instead of changing how the portal talks to the API.

## Usage

Sign in as `VENDEDOR` or `GERENTE` and open "Triagem de documentos"; drop or choose a PDF, or open a recent triage from the list. `/importar/{id}` reopens a triage directly.

## Implementation notes

- The review state of an order lives in `OrderDraftPanel` and is lost on reload; the triage itself is stored by the API and reopens with what the agent read.
- jsdom cannot send a `File` body or read a `Blob` answer the way a browser does: the upload sends `file.arrayBuffer()`, and tests answer the PDF as text and stub `URL.createObjectURL`.
- The PDF address is set on the `iframe` and the link through refs, since the lint rules forbid a state change inside an effect.
