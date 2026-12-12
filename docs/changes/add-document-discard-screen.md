---
change_id: add-document-discard-screen
date: 2026-12-11
status: in-progress
owners: [Tiago Dias Lins]
tags: [document-triage, documents]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-document-discard-screen/
---

# Discard an unused triage document (S3-18, web)

## Objective

A document nobody will use (a duplicate, a wrong file, an illegible scan, an order nobody will confirm) stayed on "Triagens recentes" forever. `pta-api` now lets the sender or the manager discard it (`add-document-discard`, S3-18, API). This change puts the discard on the triage result, with a confirmation, and shows a discarded document as done.

## Change made

- **Schema** (`document-triage-schemas.ts`): the status accepts the kind `discarded`, with optional `discardedAt` (ISO instant) and `discardedBy` (name or `null`); `discardResultSchema` checks the discard answer.
- **Call and mutation** (`document-triage-api.ts`, `document-triage-queries.ts`): `discardDocument` sends `POST /api/v1/documents/{id}/discard`; `useDiscardMutation` reads the triage and the recent triages again on success, as after a forward.
- **Button and confirmation** (`components/discard-document.tsx`): "Descartar documento" opens "Descartar este documento?" with "O documento sai da lista de triagens e nenhuma ação fica disponível. Quem descartou e quando ficam registrados.", "Cancelar", and "Descartar". A `409` shows the API's sentence inside the dialog; any other failure "Não foi possível descartar. Tente novamente." (`lib/discard-refusal.ts`, next to the other refusals).
- **Discarded state** (`DiscardedNote`, `lib/triage-labels.ts`): "Descartado por <nome> em DD/MM/AAAA às HH:MM." in America/Recife, or "Descartado em …" when the API answers no name, with "Voltar para a triagem".
- **Result** (`components/triage-result.tsx`): a new `discardAction` slot, filled by `src/app/routes/triage-result-page.tsx`, shows only while the status is waiting, illegible, or forwarded. A discarded triage shows the note instead of the actions: the kind panel (draft, forward, contract check) and the illegible links are hidden; the PDF, kind, reason, customer, alerts, and steps stay.

## Resulting behavior

- A seller or the manager opens a triage waiting for review, illegible, or forwarded, chooses "Descartar documento", and confirms: the page shows who discarded it and when, with no action, and the document leaves "Triagens recentes".
- "Cancelar" (or closing the dialog) sends nothing.
- A draft or a registered contract shows no "Descartar documento".
- A `409` shows the API's sentence; a `500` shows the retry message, never the API's text.
- A discarded triage opened by its address shows "Descartado" with who and when, and "Voltar para a triagem".

## Impact

- **API:** new call to `POST /api/v1/documents/{id}/discard`; the status schema accepts `discarded`. **Deploy this change before the API change** (`pta-api` `add-document-discard`): the strict status schema of the current web would refuse `discarded`. The optional fields keep this change compatible with the current API.
- **UI:** `/importar/{id}` only; desktop and 390 px; the shared `Dialog`, `Button`, `Banner`, and `Card` of the design system (ADR-0001).
- **Security:** who may discard is the API's rule (the sender and the manager, RN-08); the screen shows only the name the API answers.
- **Documentation:** this summary and the index row.

## Validations executed

- Red: `Tests 13 failed | 21 passed (34)` (no "Descartar documento", the status `discarded` refused, `discardedNote` missing; the two "offers no discard" cases passed already, as guards); e2e discard tests failed.
- Green: triage screens and feature `Tests 35 passed (35)`; `e2e/document-triage.spec.ts` `4 passed`. One unrelated `src/app` test (`order-submission-screen.test.tsx`, "sends the total shown and shows the outcome") failed once under the full parallel run and passed alone (`26 passed`).
- Refactor (`lib/discard-refusal.ts`): triage tests `59 passed`, e2e `4 passed`.
- Reverse proofs, one defect at a time: `19/19 caught`. The first run caught 18; "any refusal shows the API sentence" escaped because the failure test answered `500` with an empty body. The test now answers a `detail` and requires it not to show (`27734f5`), and the proof is caught.
- Manual check on the local Docker database with the API branch and fictional documents (`seed-s3-18-local.sql`, removed with `cleanup-s3-18-local.sql`): the seller discarded a waiting document (cancel first, then confirm), saw who and when, the document left the list and still opened as "Descartado"; the illegible and the forwarded documents offered the discard; the manager saw her own document and discarded the seller's illegible one; finance does not open `/importar`.
- `pnpm format:check` → `All matched files use Prettier code style!`
- `pnpm verify` → `Test Files 72 passed (72)`, `Tests 801 passed (801)`, `openspec validate --all --strict` → `Totals: 21 passed, 0 failed (21 items)`.
- `pnpm test:coverage` → all files `95.78` statements, `88.19` branches, `97.58` functions, `96.41` lines.
- `pnpm build` → `built in 562ms`.
- `pnpm test:e2e` → `52 passed (1.4m)`.
- CI is down; every gate above ran locally on 2026-12-11.

## Related artifacts

- Proposal: [openspec/changes/add-document-discard-screen/proposal.md](../../openspec/changes/add-document-discard-screen/proposal.md)
- Specification: [document-triage](../../openspec/changes/add-document-discard-screen/specs/document-triage/spec.md)
- Design: [openspec/changes/add-document-discard-screen/design.md](../../openspec/changes/add-document-discard-screen/design.md)
- Tasks: [openspec/changes/add-document-discard-screen/tasks.md](../../openspec/changes/add-document-discard-screen/tasks.md)
- API change: `pta-api` `docs/changes/add-document-discard.md`
- ADR: Not applicable for a new record. The screens follow ADR-0001 (design system) as is; the change adds a slot and a dialog inside the feature, with no new dependency or boundary.

## Usage

Open `/importar/{id}` as the seller who sent the document or as the manager, choose "Descartar documento", and confirm with "Descartar".

## Implementation notes

- The page stays after a discard so the person sees who and when; the list is read again in the background.
- The status keeps `strictObject`: the two discard fields are optional, so a status without them is still accepted.
