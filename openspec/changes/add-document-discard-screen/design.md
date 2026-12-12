## Context

`/importar/{id}` (S3-09, web) shows the PDF next to the result: the kind, the status badge, the customer, the actions of the kind (the order draft, the contract check or forward, the other document forward, the illegible links), and the agent's steps. A seller only reaches the documents they sent and the manager every one; anyone else gets "Documento não encontrado.". The API (`add-document-discard`) answers `POST /api/v1/documents/{id}/discard` with `{ id, status }` or `409` with a Portuguese sentence (draft or contract, a confirmation in progress, already discarded), and reopening a discarded triage answers `status: { kind: "discarded", label: "Descartado", discardedAt, discardedBy }`.

## Goals / Non-Goals

**Goals:** discard from the result page with a confirmation, show the discarded state, and keep the list without it.

**Non-Goals:** undo, a discarded list, discarding from the list.

## Decisions

1. **The button lives on the result, below the status.** "Descartar documento" (secondary button) shows when the status is `waiting`, `illegible`, or `forwarded`; `draft_created`, `contract_registered`, and `discarded` hide it. The API decides who may discard; the page shows it to whoever can open the document (the sender or the manager). _Rejected:_ a button per row of the list, which would discard without the PDF in view.
2. **One confirmation dialog** (shared `Dialog`): title "Descartar este documento?", text "O documento sai da lista de triagens e nenhuma ação fica disponível. Quem descartou e quando ficam registrados.", "Cancelar" and "Descartar". A `409` shows the API's sentence inside the dialog; any other failure "Não foi possível descartar. Tente novamente."; the dialog stays open on failure so the person reads it.
3. **After a discard the page stays.** The triage and the list are read again (as after a forward); the reopened triage shows the discarded state, and "Voltar para a triagem" leads back to the list, now without it. _Rejected:_ leaving the page at once, which hides who and when right after the action.
4. **Discarded state:** the badge shows the label, and a line "Descartado por <nome> em DD/MM/AAAA às HH:MM." (America/Recife, parsed with `parseAbsolute`); with no name, "Descartado em DD/MM/AAAA às HH:MM.". The actions of the kind and the illegible links are not shown; the PDF, the kind, the reason, the customer, the alerts, and the steps stay for reading.
5. **Schema:** the status keeps `strictObject`; `discardedAt` (ISO datetime) and `discardedBy` (string or `null`) are optional, as the API sends them only for `discarded`.

## Risks / Trade-offs

- [The API ships before this change] → every triage page and the list would fail on a strict status they do not know. Mitigation: this change deploys first; the optional fields keep it compatible with the current API.
- [Two people act at once] → the API answers `409` and the dialog shows its sentence; the next read shows the real status.
