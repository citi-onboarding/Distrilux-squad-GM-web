## Why

A document nobody will use (a duplicate, a wrong file, an illegible scan, an order nobody will confirm) stays on "Triagens recentes" forever, mixed with the ones still waiting for a person. `pta-api` now lets the sender or the manager discard it (`add-document-discard`, S3-18, API): it leaves the list, keeps who discarded it and when, and still opens as "Descartado" with no action left. The result page needs the button, a confirmation, and the discarded state.

## What Changes

- The triage result (`/importar/{id}`) gains "Descartar documento" while the document has no draft, no registered contract, and was not discarded. Choosing it opens a confirmation; "Descartar" sends `POST /api/v1/documents/{id}/discard`.
- A discarded triage shows the status "Descartado", who discarded it and when, and no action: no draft, forward, contract check, or discard.
- After a discard the recent triages are read again, so the document leaves "Triagens recentes".
- The status answered by the API accepts the kind `discarded` with `discardedAt` and `discardedBy`.

In scope: the button, the confirmation, the discarded state, the API call validated with Zod, unit and e2e tests (390 px and WCAG 2.1 A/AA), and the documentation.

Out of scope / non-goals:

- Undoing a discard, or a list of discarded documents.
- Deleting the PDF or the triage (the API keeps them).
- Discarding from the list itself (the button lives on the result, next to the PDF).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `document-triage`: discarding an unused document and showing a discarded one (on top of `add-document-triage-screens`, still unarchived).

## Impact

- **Business:** the triage list keeps only documents that still need a person.
- **API contract:** new `POST /api/v1/documents/{id}/discard`; the status gains the kind `discarded` with `discardedAt` (instant) and `discardedBy` (name or `null`). This change must be deployed **before** the API change, because the status is checked with a strict schema and would refuse `discarded`.
- **Security:** who may discard is the API's rule (the sender and the manager, RN-08); the screen only shows the button on pages the person can already open. No personal data beyond the name the API answers.
- **Documentation:** change summary in `docs/changes/add-document-discard-screen.md`.
