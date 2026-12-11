## Why

"Triagem de documentos" (`/importar`) still shows "Chega na Sprint 3". Customers send orders, contracts, and other documents as PDFs, and the seller or the manager types everything by hand. `pta-api` now reads a PDF, says what it is and of which customer, matches the order lines to the catalog, proposes a draft or a contract registration, records every step of the agent (S3-03, S3-07, S3-08), and lists, reopens, and forwards triages (`add-document-triage-list`, S3-09, API pull request #19). The person must see the document next to what the agent read and decide; nothing is saved without their confirmation (RN-10).

## What Changes

- `/importar` becomes the real Triagem de documentos for `VENDEDOR` and `GERENTE`: send a PDF (drag or choose, up to 10 MB) and see the recent triages with their status (`GET /api/v1/documents`).
- A result page, `/importar/{id}`, with the PDF next to the result: the kind and its reason, the status, the customer (found by CNPJ, a choice among candidates, or a search inside the portfolio), the alerts (requests in the document that the portal did not follow), and the agent's steps.
- An order: the lines read with their catalog product and situation; the person chooses the customer, reviews the marked lines, chooses a product or removes a line without one, and only then "Criar rascunho" is enabled (`POST /api/v1/documents/{id}/draft`). A customer with an open draft opens a dialog to add to it or replace its items, with a link to see that draft first. A customer of another portfolio is refused with a clear message (RN-08).
- A contract: the proposal of the agent; the manager opens "Conferir o cadastro" (the S3-08 web screen), the seller forwards it to the manager.
- Another document: the summary and who it goes to, with "Encaminhar" (`POST /api/v1/documents/{id}/forward`).
- An illegible file: a clear message, "Enviar outro documento", and "Montar pedido manualmente".
- The shared API client sends a binary body and reads a binary answer (the PDF).
- Triagem de documentos leaves the list of areas that arrive in Sprint 3.

In scope: the screens, their API calls with runtime validation, unit and e2e tests (390 px and WCAG 2.1 A/AA), and the documentation.

Out of scope / non-goals:

- The "Conferir o cadastro proposto" screen and "Contratos e avisos" (S3-08, web, its own change).
- Prices and totals on the result (the draft screen shows them; prices always come from the ERP, RN-05).
- Discarding or deleting a triage; the finance role's inbox for forwarded documents.

## Capabilities

### New Capabilities

- `document-triage`: sending a PDF, the recent triages, the result next to the document, the order turned into a draft, the contract and other document actions, and the illegible file.

### Modified Capabilities

- `portal-navigation`: Triagem de documentos is no longer an area that arrives in Sprint 3 (on top of `add-customer-risk-screens`, which must be archived first).

## Impact

- **Business:** the seller turns a customer's PDF into a draft in a few clicks and sees why; the manager receives contracts and other documents with a summary.
- **API contract:** `POST /api/v1/documents`, `GET /api/v1/documents`, `GET /api/v1/documents/{id}`, `GET /api/v1/documents/{id}/content`, `POST /api/v1/documents/{id}/draft`, `POST /api/v1/documents/{id}/forward`, plus the existing customer and product searches; the API pull request #19 must be deployed first; every answer validated with Zod at the feature boundary.
- **Security:** the PDF is read through the session like any request and shown from memory (a `blob:` address), never stored by the browser; the portfolio rule is the API's (RN-08); requests written inside a document are shown as text only.
- **Documentation:** change summary in `docs/changes/add-document-triage-screens.md`.
