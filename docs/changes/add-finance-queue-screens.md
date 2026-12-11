---
change_id: add-finance-queue-screens
date: 2026-12-11
status: in-progress
owners: [João Godoy]
tags: [orders, credit, finance-queue]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-finance-queue-screens/
---

# Finance queue screens (S3-14, web)

## Objective

The S3-14 screens sit on top of the finance queue API. The seller forwards a credit-blocked order to finance with a justification. Finance sees the waiting orders in "Fila do financeiro" (`/fila`) and approves or refuses each one on the order page. The seller sees the order waiting and, after a refusal, the reason, then opens a new order. "Fila do financeiro" leaves the Sprint 3 areas.

## Change made

- **Orders feature** (`src/features/orders/`):
  - The schemas take the statuses `AGUARDANDO_FINANCEIRO` ("Aguardando financeiro", warning tone) and `RECUSADO` ("Recusado", danger tone).
  - The order answer takes `justification` and `refusalReason`. Both default to `null`, so an API without them still parses.
  - New calls: `forwardOrder`, `approveOrder`, `refuseOrder`, and `fetchFinanceQueue`.
  - `useOrderDetailAction` runs try-again, forward, approve, and refuse.
  - `useFinanceQueueQuery` uses the key `["orders", "finance-queue"]`. Every order action marks the queue stale.
  - `formatDayAndTime` ("11/12 às 10:00", America/Recife) and `FINANCE_QUEUE_PATH`.
  - `FORWARD_FAILED` is the fallback when a forward fails without an answer.
- **`ForwardToFinance`** (new component): the field "Justificativa para o financeiro" and the button "Encaminhar ao financeiro". An empty justification shows "Escreva a justificativa para encaminhar.".
  - It shows on a blocked order, in the order builder and on the order page.
  - `OrderView` shows the block's figures while the order waits and after a refusal.
- **Order page** (`src/app/routes/order-detail-page.tsx`):
  - **Blocked order:** the card "Pedido barrado por crédito e ainda não encaminhado" shows total, available, and how much the total passes by, with the forward.
  - **Finance:** the card "Decisão do financeiro" shows the block's figures and the buttons "Recusar" and "Aprovar e enviar ao ERP".
    - "Recusar" opens the dialog "Recusar pedido #N", with the field "Motivo" (required) and "Recusar pedido".
    - The dialog is mounted only while the order waits, so "Cancelar" forgets the reason typed.
    - When another user decided the order meanwhile, the dialog closes and the API's refusal shows on the page.
  - **Seller and manager:** they see "Aguardando a decisão do financeiro." and the card "Justificativa do vendedor".
    - On a refused order, they see "Recusado pelo financeiro.", "Motivo: …", and the link "Abrir pedido novo" to `/pedidos/novo?cliente=<code>`.
  - The page's "Voltar" link goes back to `/fila` when the order was opened from there.
- **`/fila`** (`src/app/routes/finance-queue-page.tsx`, `FINANCEIRO` only):
  - The page shows the badge "N aguardando" and one card per order: number, customer, "<seller> · encaminhado em DD/MM às HH:MM", the justification, Total, Disponível, Passou, and "Abrir e decidir".
  - It also has an empty state and an error state with "Tentar novamente".
  - The figures wrap to a second row before a value breaks.
- **Routing:** `router.tsx` routes `fila` to the new page, and `portal-sections.ts` drops it from the Sprint 3 areas.
- **Tests:**
  - New `src/app/finance-queue.test.tsx` and `src/features/orders/__tests__/finance-queue-api.test.ts`.
  - The order detail, builder, and list tests were extended.
  - The fixtures gained a fake forward and an empty queue.
  - New `e2e/finance-queue.spec.ts`.
  - `e2e/sprint-3-areas.spec.ts` now opens "Usuários" as `ADMINISTRADOR`, since `/fila` is no longer a Sprint 3 area.

## Resulting behavior

- On a blocked order, the seller writes a justification and forwards. The order becomes "Aguardando financeiro" with "Pedido encaminhado ao financeiro.", and the justification shows on the page and in the history.
  - With an empty justification, nothing is sent and the field shows its error.
  - A refusal of the API shows its Portuguese message. A failure without an answer shows "Não foi possível encaminhar o pedido. Tente de novo."
- `/fila` lists the waiting orders, oldest first, with the figures and the justification. "Abrir e decidir" opens the order. With no order waiting, the page says "Nenhum pedido aguardando decisão".
- Finance approves:
  - the order is sent and shows "Aprovado pelo financeiro.";
  - with changed prices it goes back to draft, with the API's message;
  - when the ERP does not answer, the order stays waiting with the API's message.
- Finance refuses with a reason. The order is "Recusado", and the seller sees the reason and "Abrir pedido novo", which opens a new draft for the same customer.
- Sellers and managers never see the decision buttons, and finance never sees the forward. `/fila` is open to `FINANCEIRO` only.
- The list's status filter takes "Aguardando financeiro" and "Recusado".

## Impact

- **Routes and navigation:**
  - `/fila` is now a real screen.
  - Finance's menu already listed it, and finance still lands on it after sign-in.
- **Components:** one new feature component, `ForwardToFinance`. The shared `Dialog`, `TextareaField`, `Banner`, `Card`, and `Badge` are reused unchanged.
- **API:** the change needs the `pta-api` change `add-finance-queue`, so the API must be deployed first. Against an older API, the new fields read as `null` and the new routes answer `404`.
- **Environment, build, compatibility:** no new variable or dependency.
- **Risk:** low. The new paths are covered by unit tests and e2e tests, at desktop and at 390 px.

## Validations executed

- Cycle 1 (statuses, forward, queue page):
  - Red: `Tests 10 failed | 61 passed (71)`.
  - Green: `Tests 730 passed (730)`.
  - Reverse proofs: 10, all caught.
- Cycle 2 (decision, dialog, refused order):
  - Red: `Tests 16 failed | 109 passed (125)`.
  - Green: `Tests 747 passed (747)`.
  - Reverse proofs: 22. Three were missed at first:
    - The wrong time zone of the day was caught after the test was made to cross midnight.
    - The refusal shown twice was caught after the test asserted a single occurrence.
    - "Dialog does not close" exposed dead code, which was removed.
- e2e reverse proof: removing the label of "Motivo" failed the axe check with `Form elements must have labels`.
- Review fixes (`citi-review-change`):
  - the conflict while the dialog is open;
  - the reason kept after "Cancelar";
  - the builder's forward message;
  - list labels and the "Recusado" filter;
  - the dialog focus described as the shared primitive behaves.
    Their tests failed first: `Tests 2 failed | 57 passed (59)`. The new proofs "conflito some sem explicação" and "construtor diz enviar no lugar de encaminhar" were caught.
- `pnpm format:check`: exit 0.
- `pnpm verify`: `Tests 753 passed (753)`; `openspec validate --all --strict` `Totals: 18 passed, 0 failed (18 items)`.
- `pnpm build`: exit 0.
- `pnpm test:coverage`: `Tests 753 passed (753)`; all files `97.22` statements, `90.06` branches, `98.14` functions, `97.65` lines.
- `pnpm test:datetime-timezones`: `Tests 7 passed (7)`.
- `pnpm test:e2e`: `47 passed`.
- Manual check with the API branch, on a throwaway local PostgreSQL with test users and a fake ERP address:
  - **Forward and queue:** forwarding with an empty justification was refused; forwarding with one put the order in the queue.
  - **Approve:** approving with the ERP unreachable kept the order waiting.
  - **Refuse:** the dialog refused an empty reason; with a reason, the order was refused.
  - **Seller after the refusal:** the seller saw the reason and opened a new draft.
  - **Layout fix:** the check showed the queue figures breaking between "R$" and the number at a narrow width. The figures now wrap to a second row, and the gates above ran again after the fix.
- CI is down; every gate above ran locally on 2026-12-11.

## Related artifacts

- Proposal: [`openspec/changes/add-finance-queue-screens/proposal.md`](../../openspec/changes/add-finance-queue-screens/proposal.md)
- Specifications: [`finance-queue`](../../openspec/changes/add-finance-queue-screens/specs/finance-queue/spec.md), [`portal-navigation` delta](../../openspec/changes/add-finance-queue-screens/specs/portal-navigation/spec.md)
- Design: [`design.md`](../../openspec/changes/add-finance-queue-screens/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/add-finance-queue-screens/tasks.md)
- API: `pta-api` change `add-finance-queue`
- ADR: [ADR-0001](../adr/0001-design-system.md) (design system). No new ADR: the change adds one screen and new states of the order page on the existing layering and shared components, without a new dependency, provider, or way of talking to the API.

## Usage

- **Seller:** open a blocked order in "Meus pedidos" and forward it.
- **Finance:** sign in as `FINANCEIRO`, open "Fila do financeiro", and choose "Abrir e decidir".

## Implementation notes

- The queue shows the figures of the block the seller forwarded. The approval checks the ERP again on the server.
- The 500-character limit of the justification and the reason is checked only by the API. The web shows the API's refusal.
