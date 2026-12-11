## Context

`/importar` renders the "Chega na Sprint 3" state. `pta-api` answers the upload (`201` with the triage, which can take tens of seconds because it calls the AI), the list, the reopened triage, the PDF, the draft confirmation (`409` with `openOrder` or `draftOrder`), and the forward. The shared API client sends only JSON and reads only JSON, with a 10 s timeout. Features do not import each other, so customer and product searches live in `customers` and `orders`. See proposal.md for scope.

## Goals / Non-Goals

**Goals:** a `document-triage` feature with its API calls, schemas, queries, mutations, and components; the `/importar` and `/importar/:id` pages; binary requests in the shared client.

**Non-Goals:** the S3-08 contract screens, prices on the result, the mobile app.

## Decisions

1. **One feature, `document-triage`,** owning the six document calls, their Zod schemas, the queries and mutations, the labels, and the components (upload, recent list, result, customer choice, order review, open-draft dialog, steps, contract and other actions). The customer search and the product search come from `customers` and `orders` through slots filled by the result page in `src/app` (`renderCustomerSearch`, `renderProductSearch`), as the customer profile does with the risk card. Alternative rejected: copying the searches into the feature, which would make it own other capabilities' API.
2. **Two addresses.** `/importar` holds the upload and the recent triages; `/importar/:id` holds a result, so a triage can be reopened from the list, shared with a colleague of the same role, or reloaded. After a successful upload the page seeds the triage query with the `201` answer and opens `/importar/{id}` without a second request.
3. **Binary requests in the shared client.** A `Blob` or `ArrayBuffer` body is sent as is, with the content type given by the caller, never as JSON; `requestBlob` reads a binary answer with the same session, timeout, `401`, and error handling as `request`. The upload passes a 120 s timeout (the AI reading); every other call keeps 10 s.
4. **The PDF is shown from memory.** The page reads `/content` with `requestBlob` and shows it in an `iframe` from a `blob:` address, revoked when the page closes, with a link "Abrir em outra aba" for small screens. Pointing the `iframe` at the API would depend on the API's frame headers and on the cookie reaching a frame; the blob keeps the session handling of every other request.
5. **Review state lives in `OrderDraftPanel`** (inside the feature), keyed by draft line: the chosen customer, each line's quantity, whether a marked line was checked ("Conferido"), and the product chosen for a line without one or its removal. "Criar rascunho" is enabled only when a customer is chosen, every line marked for review is checked with a whole quantity of at least 1, and every line without a product has one (checked, with a whole quantity) or was removed. The body sends `{ productCode, quantity }` per line; prices never leave the API (RN-05).
6. **Open draft.** A `409` with `openOrder` in `rascunho` opens a dialog: "Acrescentar ao pedido" (`mode: add`), "Substituir os itens" (`mode: replace`), "Ver o rascunho" (opens `/pedidos/novo?cliente={code}` in another tab), and "Cancelar". A `409` with `openOrder` in another status, or with `draftOrder`, shows the API's sentence, with a link to that order. A `403` shows "Esse cliente é de outra carteira. Escolha um cliente da sua carteira." (RN-08); a `422` shows the API's sentence.
7. **Status and labels are built in the feature** from the API's `status` (its label is shown as is) and kind (`order` "Pedido", `contract` "Contrato", `other` "Outro documento", `illegible` "Não lido"); tool names of the steps get Portuguese labels, and an unknown tool shows its name.
8. **The contract button links to `/contratos/conferir/{id}`,** the route of the S3-08 web screen. Both web pull requests are merged together; until then the link opens the not-found page, and the e2e covers only the link.
9. **Dates in America/Recife,** "DD/MM/AAAA às HH:MM", as the rest of the portal.

## Risks / Trade-offs

- [The API pull request is not deployed with this one] → the new requests answer `404` and the pages show their failure states; both pull requests are linked and the API goes first.
- [The AI takes long] → the upload waits up to 120 s with "O agente está lendo o documento e consultando o portal…" and the button disabled; a timeout shows a failure with "Tentar novamente".
- [Very wide tables on a phone] → the lines table scrolls inside its own area (shared `DataTable`), and the PDF stacks above the result below 1024 px; checked by the 390 px e2e.
- [The S3-08 web screen is not merged yet] → decision 8.

## Migration Plan

Deploy `pta-api` (#19) first, then `pta-web`. Rolling back the web restores the "Chega na Sprint 3" state; the API change is additive.
