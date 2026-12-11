## Context

`/contratos` renders the "Chega na Sprint 3" state for `GERENTE`. The S3-09 result already links a contract triage to `/contratos/conferir/{documentId}` for the manager. `pta-api` reopens a triage with `contract: { read, proposal }`: each proposal field has `value`, `excerpt`, `original` (when an amendment changed it), and `reason` (when empty), and `read.amendments` lists the amendments in the file. `POST /api/v1/contracts` takes `documentId`, `number`, `customerCode`, `startDate`, `endDate`, `noticeDays` (0 to 365), `autoRenewal`, and the optional `paymentTerms` and `minimumMonthlyVolumeCents`; it answers `201`, or `400`, `404`, `409`, `422` with a Portuguese `detail`. `GET /api/v1/contracts` answers `{ contracts, alerts }` with each contract's `noticeDeadline`, `situation` (`kind` and `label`), and `noticeHandled`.

## Goals / Non-Goals

**Goals:** a `supply-contracts` feature with its calls, schemas, queries, mutations, and components; the `/contratos` and `/contratos/conferir/:documentId` pages.

**Non-Goals:** editing a registered contract, the mobile Avisos tab, the finance queue alerts.

## Decisions

1. **Its own OpenSpec change and feature, in the S3-09 pull request.** `supply-contracts` is a capability of its own (card S3-08); it ships with `add-document-triage-screens` because that result links to the check page.
2. **The check page reads the triage again.** It uses `GET /api/v1/documents/{id}` and the PDF through `requestBlob`, as the S3-09 result does. The feature keeps its own Zod schema of the parts it uses (the contract proposal, the amendments, the matched customer, and the status), since features do not import each other.
3. **The form starts from the proposal.** Number, start, end, notice days, automatic renewal (Sim / Não), payment terms, and minimum monthly volume in reais. Under each field: "Do contrato: “<excerpt>”"; when an amendment changed it, "Antes do aditivo: <original>"; when empty, the reason. A banner "Este contrato tem termo aditivo. Valem a vigência e as condições do aditivo mais recente." when `read.amendments` is not empty.
4. **Customer.** The customer the triage matched, with "Buscar outro cliente…" through a slot filled in `src/app` with the customer search (the manager sees every portfolio). Without a match, the search is the only way.
5. **Checks before sending.** Number, customer, start, and end required; end not before start; notice days a whole number from 0 to 365; automatic renewal chosen; volume a non-negative amount in reais ("15000,00" or "15.000,00"). "Confirmar e salvar contrato" stays disabled until they hold, with a hint of what is missing. The notice deadline shown is the end minus the notice days, recomputed on each change; the API computes the stored one.
6. **After saving.** The list and the triage are read again and the page goes to `/contratos` with "Contrato <number> cadastrado.". A refusal shows the API's sentence (`409` number or document already registered, `422`, `404`, `400`).
7. **States of the check page.** A triage that already became a contract shows "Este contrato já foi cadastrado." with "Ver contratos"; a triage without a contract proposal shows "Este documento não é um contrato." (the page's "Voltar para a triagem" stays); not found (`404` or `400`) "Documento não encontrado.".
8. **Contratos e avisos.** The alerts box "N avisos pedem ação" (situation, number, customer, notice deadline, "Marcar como tratado"); the table in the API's order with Cliente, Contrato ("renova sozinho" when automatic), Fim da vigência, Aviso prévio, Data limite de aviso, Situação, and Aviso tratado ("por <name> em DD/MM/AAAA às HH:MM", or "—"). "Cadastrar contrato pela triagem" links to `/importar`. Marking reads the list again; a failure shows "Não foi possível marcar o aviso. Tente novamente.".
9. **Dates.** Calendar days as "DD/MM/AAAA"; the handled time in America/Recife, as the rest of the portal. The situation label comes from the API, so "today" is always Recife's.

## Risks / Trade-offs

- [The manager edits the end or the notice days] → the deadline on screen is recomputed the same way the API does (RN-11); the saved contract carries the API's.
- [The triage matched no customer] → the save stays disabled until she chooses one.
- [The outdated-data warning] → the list shows customer names from the portal, so it keeps the customers freshness warning, as the other real screens.

## Migration Plan

`pta-api` #19 is in `develop`. Rolling back the web restores the "Chega na Sprint 3" state.
