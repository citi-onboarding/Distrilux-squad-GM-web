## Why

Supply contracts are kept in folders and renewals are missed. `pta-api` already reads a contract PDF, proposes its registration with the excerpt each field came from, saves it only when the commercial manager confirms, lists the contracts by notice deadline with their situation, and records who handled each notice alert (S3-08, API pull request #19). The portal still shows "Chega na Sprint 3" in Contratos e avisos, and the S3-09 result sends the manager to "Conferir o cadastro" (`/contratos/conferir/{id}`), a page that does not exist yet. The S3-08 card asks for the two web screens: Conferir o cadastro proposto and Contratos e avisos.

## What Changes

- A page `/contratos/conferir/{documentId}`, for `GERENTE` only: the contract PDF next to the proposed registration. Every field comes filled with the proposal and can be edited, with "Do contrato:" and the excerpt it came from, the original value when an amendment changed it, or why it is empty. The customer the triage found, or one the manager searches. The notice deadline recomputed as she types (end of validity minus notice days, RN-11). "Confirmar e salvar contrato" (`POST /api/v1/contracts`) and "Descartar". Nothing is saved without her confirmation (RN-10).
- `/contratos` becomes the real Contratos e avisos, for `GERENTE` only: the alerts that ask for action with "Marcar como tratado" (`POST /api/v1/contracts/{id}/notice-handled`), and every contract ordered by notice deadline with its situation and who handled its alert (`GET /api/v1/contracts`), plus "Cadastrar contrato pela triagem".
- Contratos e avisos leaves the list of areas that arrive in Sprint 3.

In scope: the two screens, their API calls with runtime validation, unit and e2e tests (390 px and WCAG 2.1 A/AA), and the documentation. It ships in the same pull request as `add-document-triage-screens` (S3-09), which links to the check page.

Out of scope / non-goals:

- Editing or deleting a registered contract.
- The app's Avisos tab and the finance queue alerts (S3-13, S3-14).
- Reading the contract again from the screen; a new PDF goes through the triage.

## Capabilities

### New Capabilities

- `supply-contracts`: the check of the proposed registration and the contracts with their notice alerts.

### Modified Capabilities

- `portal-navigation`: Contratos e avisos is no longer an area that arrives in Sprint 3 (on top of `add-document-triage-screens`).

## Impact

- **Business:** the manager registers a contract from its PDF in one screen, checking each field against the document, and sees which renewals need a notice and until when.
- **API contract:** `GET /api/v1/documents/{id}`, `GET /api/v1/documents/{id}/content`, `POST /api/v1/contracts`, `GET /api/v1/contracts`, `POST /api/v1/contracts/{id}/notice-handled`, and the customer search; already in `develop` (#19). Every answer validated with Zod at the feature boundary.
- **Security:** managers only, in the router and in the API; nothing stored by the browser.
- **Documentation:** change summary in `docs/changes/add-supply-contract-screens.md`.
