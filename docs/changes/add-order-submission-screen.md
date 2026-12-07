---
change_id: add-order-submission-screen
date: 2026-12-07
status: in-progress
owners: [João Godoy]
tags: [web, orders, credit, erp, accessibility]
related_adrs: []
openspec_change: openspec/changes/add-order-submission-screen/
---

# Send the order to the ERP (S2-09, web)

## Objective

Let the seller send the draft of S2-08 to the ERP and see what happened to it (F09, F10, RN-05, RN-12): sent with the ERP number, blocked by credit with the figures, refused, or with a sending error to try again. The rules and the ERP call come from the `pta-api` change of the same task (`submit-order-to-erp`); the web follows its new `OrderResponse`.

## Change made

- `src/features/orders/api/orders-schemas.ts`: `draftSchema` became `orderSchema`, still strict, with the five statuses, `erpNumber`, `message`, and `creditCheck`; new types `OrderStatus` and `CreditCheck`.
- `orders-api.ts`: `submitOrder` (`POST /api/v1/orders/{id}/submit` with `confirmedTotalCents`) and `reopenOrder` (`POST /api/v1/orders/{id}/reopen`).
- `orders-queries.ts`: `useOrderAction` puts the answered order in the cache under the customer's key; after a `409`, a `5xx`, or a failure without Problem Details it opens the order again (`orderMayHaveChanged`), because its status may have changed on the server. `useStartNewOrder` forgets a sent order so **Novo pedido** opens the customer's order again, and a cached `ENVIADO` order is read again on the next opening (`staleTime` 0). `useSavedOrder` reads the order as last saved.
- `src/features/orders/components/`: `SendOrderButton`, `OrderMessage` (banner tone by status), `OrderView` (read-only view of the other statuses), `OrderItemsList`, and `SummaryFigures`, now also used by `DraftSummary`.
- `src/app/routes/draft-order-page.tsx`: the same `/pedidos/novo?cliente=<code>` route shows the editor for `RASCUNHO` and `OrderView` for every other status; the editor gained **Enviar ao ERP**, the order's message, and the refusal banner of a sending. Sending waits for a quantity still being saved and sends the saved total; a change saved on the screen clears the refusal of a sending; `useHeadingFocusOnStatusChange` moves the focus to the heading when the status changes.
- Tests: `orders-api.test.ts`, `draft-order-screen.test.tsx`, the new `order-submission-screen.test.tsx`, `e2e/order-submission.spec.ts`, the submit and reopen routes in the fake orders API (`src/app/testing/order-fixtures.ts`), and `renderOrderScreen` (`src/app/testing/render-order-screen.tsx`).

## Resulting behavior

- A draft has **Enviar ao ERP** in the summary. It sends the total shown (a quantity typed right before is saved first, and its new total is sent) and reads "Enviando ao ERP..." while waiting; meanwhile it cannot be pressed again and the items cannot be changed. It is unavailable with no items, while a change is saved, and when the customer may not order. A total above the synchronized credit does not disable it: the summary still shows how much it passes, and the API decides on the ERP's current credit.
- **Sent:** "Pedido #<id> · <razão social>", "Enviado ao ERP", the items, "Nº no ERP <number>", the total, "Disponível após o pedido", **Voltar para o cliente**, and **Novo pedido**, with the API message in a success banner. **Novo pedido** opens a new editable draft for the customer.
- **Blocked by credit:** "Bloqueado por crédito" with the limit, the open and overdue amounts, the available credit, the total, and "Passou do limite"; **Ajustar pedido** reopens it as an editable draft with "Pedido reaberto para ajuste.".
- **Sending error:** the API message in a danger banner and **Tentar de novo**, which sends again with the total shown.
- **Still sending** (another tab or a stopped process): "Enviando ao ERP..." and **Atualizar**, which opens the order again and shows it as the API answers it.
- **Prices changed in the ERP:** the API answers the draft with the new total and its message in a warning; the draft stays editable.
- A refusal (for example `422` with inactive products, or `403`) shows the API message and keeps the draft editable; the message goes away once a change is saved. A `409` or a `5xx` shows the message and opens the order again; a failure without an answer shows "Não foi possível enviar o pedido. Tente de novo." and opens the order again. The order read again is shown as the API answers it.
- When a sending, a reopening, or **Novo pedido** changes the view, the keyboard focus goes to the page heading; opening the screen leaves the focus alone.
- An answer outside the contract (an unknown status) shows "Não foi possível abrir o pedido." with **Tentar novamente**.

## Impact

- **API contract:** uses `POST /api/v1/orders/{id}/submit` and `POST /api/v1/orders/{id}/reopen`, and reads the new `OrderResponse` of `pta-api` S2-09.
- **Release order (risk):** the strict schema of S2-08 refuses the S2-09 answer (new fields), and the new schema refuses the S2-08 answer (fields missing). This web change and the `pta-api` S2-09 version must reach `main` together, since the test environment deploys both from `main`.
- **Security:** credit, prices, statuses, and the ERP call are decided by the server; the screen sends only the total it shows, which the API checks against the ERP prices. No order data is logged; order data stays under the `orders` keys cleared on sign-in, **Sair**, and an expired session (S2-05).
- **Navigation:** no new route; `/pedidos/novo` shows the customer's open order in any status.

## Validations executed

Run on `feat/s2-09-order-submission-web` (cut from `develop` after `add-draft-order-screen` was merged) on 2026-12-07:

- `openspec validate add-order-submission-screen --strict` → `Change 'add-order-submission-screen' is valid`.
- Cycle 1, the order response in every status. Red: 46 tests that open an order failed, because the strict schema of S2-08 refused the new fields and statuses. Green: `orderSchema`; `pnpm test` → `Tests 431 passed (431)`.
- Cycle 2, sending. Red: `Tests 11 failed | 431 passed (442)` (no **Enviar ao ERP**, no submit route). Green: `Tests 442 passed (442)`. Refactor: `SendOrderButton` and `renderOrderScreen`; `pnpm verify` → `Tests 442 passed (442)`, OpenSpec `11 passed`.
- Cycle 3, blocked, sent, error, and still sending. Red: `Tests 6 failed | 442 passed (448)`. Green: `Tests 448 passed (448)`. Refactor: `SummaryFigures` shared with `DraftSummary`; `pnpm verify` → `Tests 448 passed (448)`, `pnpm test:e2e` → `23 passed`. In this cycle `e2e/draft-order.spec.ts` was found failing (its fake draft lacked the new fields, which cycle 1 missed because it did not run E2E); its fixture now has them.
- Branch review (impartial agent, 2026-12-07): **Novo pedido** after a sent order kept showing it (cached with `staleTime: Infinity` under the same key); the focus fell to the page body when the status changed the view; the refusal of a sending stayed after the seller fixed the order; a quantity typed right before pressing **Enviar ao ERP** could race the sending and send the old total; and the **Atualizar**, `409`, and failure tests counted the reading again without checking what was shown, with no `403` test.
- Cycle 4, review fixes. Spec first (new scenarios and the "Status change announced" requirement). Red: `pnpm vitest run src/app/order-submission-screen.test.tsx` → `Tests 5 failed | 17 passed (22)` (**Novo pedido** still on the sent order; focus not on the heading after sending and after **Ajustar pedido**; refusal still shown after removing the item; `confirmedTotalCents` `2580` sent instead of `6450`); the new `403`, **Atualizar**, `409`, failure, and "no focus on opening" tests passed and guard the fixes. Green: `Tests 22 passed (22)`; `pnpm verify` → `Tests 455 passed (455)`; `pnpm test:e2e` → `23 passed`. Refactor: the focus rule became `useHeadingFocusOnStatusChange`; the same gates passed again.
- Reverse proofs of cycle 4 (5, each broken on purpose and put back; `pnpm vitest run src/app`): **Novo pedido** without forgetting the cache → `1 failed`; sending without waiting for the save → `1 failed`; refusal not cleared after a saved change → `1 failed`; no focus on the heading → `2 failed`; focus moved on opening → `1 failed`.
- Reverse proofs of cycles 1 to 3 (14, each broken on purpose and put back): button disabled above the synchronized credit; a total other than the one shown sent; `canOrder` ignored; an empty order sendable; no reload after a `409`; no reload after a network failure; any status accepted by the schema; a non-draft shown editable; **Ajustar pedido** sending instead of reopening; wrong "Passou do limite" figure; no ERP number; the message hidden; a network failure silent; items editable while sending. All 14 caught by a failing test.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → `Tests 455 passed (455)`, `openspec validate --all --strict` `11 passed, 0 failed`, `skills:check` passes.
- `pnpm test:coverage` → all files 96.76% statements, 91.26% branches, 96.93% functions, 97.12% lines; `features/orders/api` 100% lines.
- `pnpm build` → built; Vite still warns that the main chunk is above its 500 kB advice limit (unchanged by this change).
- `pnpm test:e2e` → `23 passed`, including the blocked and sent views without WCAG 2.1 A/AA violations and without horizontal overflow on desktop and at 390 px.
- Screens checked in the browser with the E2E fake API (draft with **Enviar ao ERP**, blocked, sent).

## Related artifacts

- Proposal: [`openspec/changes/add-order-submission-screen/proposal.md`](../../openspec/changes/add-order-submission-screen/proposal.md)
- Specification: [`orders` delta](../../openspec/changes/add-order-submission-screen/specs/orders/spec.md)
- Design: [`openspec/changes/add-order-submission-screen/design.md`](../../openspec/changes/add-order-submission-screen/design.md)
- Tasks: [`openspec/changes/add-order-submission-screen/tasks.md`](../../openspec/changes/add-order-submission-screen/tasks.md)
- API: `pta-api` change `submit-order-to-erp` (S2-09)
- ADR: Not applicable. The change follows the API contract and the existing web patterns (same route, mutations that replace the cached order, strict Zod schemas); it adds no dependency, boundary, or cross-project decision. The credit decision on the ERP's current credit is ADR-0002 of `pta-api`.

## Usage

On the customer profile, **Novo pedido** opens the customer's open order (a new draft once the last one was sent); with items, **Enviar ao ERP** sends it. The finance queue for blocked orders is S2-10.

## Implementation notes

- No polling while `ENVIANDO`: the sending is one request, and the API turns an order left `ENVIANDO` for more than 5 minutes into `ERRO_ENVIO`.
- A long ERP outage holds the request for about a minute and a half before `ERRO_ENVIO`; the button shows the wait.
- The screen shows the order's `message` exactly as the API answers it; whether a draft message (for example the price change) is cleared after an edit is decided by the API.
- Out of scope: the order list and history (S2-11) and the finance queue (S2-10).
