---
change_id: add-draft-order-screen
date: 2026-12-05
status: in-progress
owners: [Tiago Dias Lins]
tags: [web, orders, credit, accessibility]
related_adrs: []
openspec_change: openspec/changes/add-draft-order-screen/
---

# Draft order screen with whole rolls (S2-08, web)

## Objective

Give the seller the Novo pedido screen of S2-08 (F08, US-005): open the customer's draft from the profile, add products by ERP code with list prices, sell roll products in whole rolls (or in meters converted to rolls), and see the total against the available credit on every change. The data and every rule come from the `pta-api` change of the same task (`add-draft-order`).

## Change made

- `src/shared/lib/format-money.ts`: `formatBrl` moved here from the customers feature (which re-exports it), so orders can use it without importing another feature.
- `src/features/orders/api/`: Zod schemas of the draft and the product search (integer cents, no extra fields); `fetchProducts`, `openDraft` (`POST /api/v1/orders`), `addItem`, `changeItem`, and `removeItem` (codes URL-encoded); `useDraftQuery` (no retry, no refetch on focus), `useProductSearchQuery` (from 2 characters, one minute fresh), `useDraftChangeMutation`, which writes the returned draft straight into the cache, and `useDraftChanges`, which sends one change at a time and lets leaving wait for the change being saved.
- `src/features/orders/components/`: `QuantityField` (text field with `inputMode="numeric"` and the unit written inside it, a highlighted state for meters, and a hint linked by `aria-describedby`), `ProductResults` (one form per result with **Rolos**/**Metros** for roll products), `DraftItemsTable` (quantity saved on blur or Enter, once; put back when saving fails), and `DraftSummary`.
- `src/features/orders/lib/`: `order-format.ts` (`formatSavedTime` in Recife time, `parseWholeQuantity`, `quantityUnitLabel`, `previewRolls`) and `api-refusal.ts`.
- `src/app/routes/draft-order-page.tsx` and the `/pedidos/novo` route for `VENDEDOR` and `GERENTE`.
- `src/shared/ui/data-table.tsx` (from S2-07): the scroll area is a labelled, focusable group, so a table wider than its card can be scrolled by keyboard.
- Tests: `orders-api.test.ts`, `draft-order-screen.test.tsx`, `e2e/draft-order.spec.ts`, and the fake orders API in `src/app/testing/order-fixtures.ts` (fictional prototype products only).

## Resulting behavior

- **Novo pedido** on the profile opens `/pedidos/novo?cliente=<code>` with "← <razão social>", "Novo pedido · <customer>", and "Rascunho #<id> salvo automaticamente às HH:MM" ("Salvando..." while a change is on its way). Opening it again resumes the same draft.
- Without a customer the screen says "Escolha um cliente na tela Clientes para montar um pedido."; another portfolio or an unknown customer shows the refusal with **Voltar para Clientes**; a customer who may not order shows the API reason with **Voltar para o cliente**; any other failure "Não foi possível abrir o pedido." with **Tentar novamente**.
- The product search runs 300 ms after typing stops, from 2 characters, and lists code, description, unit, and list price; "Nenhum produto encontrado." when empty, and "Mostrando N de T produtos. Refine a busca." above 20.
- Each quantity field shows its unit inside it ("rolos", "m", "un", …). On a roll product, **Metros** fills the meters of one roll (100, 50, or 5 m, as the API says), highlights the field in the warning tone, says how many meters one roll has, and previews the result before sending ("= 4 rolos (400 m)"). After adding, the notice for the customer ("350 m viram 4 rolos (400 m).") appears in the warning tone.
- Quantities must be whole numbers above zero: `0`, `2,5`, and `-1` are not sent and show "Use número inteiro maior que zero.".
- "Itens do pedido (n/50)" lists code, product, unit, price, quantity (unit inside the field), subtotal, and **Remover**; a product no longer active is marked "Inativo no ERP". At 50 items a banner says the order is full, and a product already in it can still be summed.
- The summary shows the available credit, the order total, and the available after the order, with "Passa do limite em R$ X." when above; recalculated on every change.
- API refusals (inactive product, 50 items, quantity above 9.999, product not sold in rolls) appear as an alert with the API message.
- While a change is being saved, the quantity fields are read-only and **Adicionar**/**Remover** are marked unavailable (`aria-disabled`), so the keyboard focus stays where it was and nothing is sent twice; the focus stays on a quantity field after its new quantity is saved.
- When saving a quantity fails, the alert shows the failure and the field goes back to the saved quantity; typing the new value again sends it again.
- **Salvar rascunho e sair** returns to the customer profile once the change being saved is saved; if it fails, the screen stays open with the alert.

## Impact

- **API contract:** unchanged; uses `GET /api/v1/products`, `POST /api/v1/orders`, `POST /api/v1/orders/:id/items`, and `PATCH`/`DELETE /api/v1/orders/:id/items/:productCode` of `pta-api` S2-08.
- **Security:** roles, portfolio, prices, roll lengths, credit, and limits are decided by the server; the screen only shows what the API returns and never sends a total or a price. The product search text goes only to the API; the web logs nothing about it. Draft and product data live under `orders` keys, removed on sign-in, **Sair**, and an expired session (S2-05).
- **Navigation:** the Pedidos area keeps its provisional state until S2-11; only `/pedidos/novo` is new.

## Validations executed

Run on `feat/s2-08-draft-order-web` (cut from `feat/s2-07-customers-web`, which was merged in again in `b68d34c`) on 2026-12-05:

- Red (`ce3a5ba`): `orders-api.test.ts` and `draft-order-screen.test.tsx` failed because `features/orders` did not exist and `/pedidos/novo` was the not-found page.
- Green (`b46ca70`): the screen and `features/orders`; lint asked for two fixes (an unused variable in the fixture and an irregular space in `format-money.ts`).
- Refactor (`2455873`): `QuantityField` and `refusalDetail` shared inside the orders feature; the same tests passed again.
- Quantity fields fix (found in manual verification): with `type="number"`, the browser blocked `0`/`-1` before the screen saw them and dropped the comma, so `2,5` was sent as `25`. The fields became text with `inputMode="numeric"` and the form `noValidate`; the tests now type text into textboxes.
- Layout fix (found in manual verification, `76543b6` Red, `2ff4539` Green): between 1024 px and about 1250 px the items card grew to the table width and ran under the summary, and the search field covered "Total do pedido". `e2e/draft-order.spec.ts` checks the columns apart at 1100 and 1280 px; the left column became `grid-cols-1`, so the table scrolls inside its card.
- Rolls and meters (manual verification feedback, `51dc565` Red, `4a6fce2` Green): 8 new tests (unit inside the field, meters of one roll per product, highlighted meters field, previews `350` → "= 4 rolos (400 m)" and `30` → "= 1 rolo (100 m)", no preview in rolls, notice in the warning tone). The first Green run had 1 failure from a test holding an old list of results; the helper now queries the list again on each try.
- Gates before the review: `pnpm verify` → `Tests 387 passed (387)`, OpenSpec `8 passed`; coverage 96.45% statements; `pnpm test:e2e` → `19 passed`.
- Manual verification on 2026-12-05, 13 steps, with `pnpm dev` against the local `pta-api` in Docker (`feat/s2-08-draft-order-api`) and the fictional prototype customers and products (local database only, never the legacy spreadsheets): the seller opens the draft from the profile; searches products; adds a product sold by unit; adds 350 m of a 100 m roll product and sees the preview and then "350 m viram 4 rolos (400 m)." in yellow; each roll product fills its own meters (100, 50, 5); `0`, `2,5`, and `-1` are refused on screen; a quantity changes on Enter and an item is removed; an order above the credit shows how much it passes; **Salvar rascunho e sair** returns to the profile and **Novo pedido** resumes the same draft; at 1100/1280 px the columns stay apart; at 390 px the page fits (only the items table scrolls inside its card). All 13 passed.
- Review fixes (impartial review before the PR, on 2026-12-05): saving a quantity recreated its field (`key={item.quantity}`) and disabling fields and buttons while saving dropped the keyboard focus to the start of the page; a failed quantity save left the unsaved value in the field and blocked sending it again; and **Salvar rascunho e sair** navigated at once, hiding a failure of the quantity it had just triggered. Spec first (`5cb25f2`). Red (`f16fa62`): `pnpm vitest run src/app/draft-order-screen.test.tsx` → `Tests 4 failed | 39 passed (43)` (focus after saving, **Adicionar** `aria-disabled` and sent once, quantity put back, staying on the screen when leaving fails; "leaves only after the quantity is saved" passed and guards the fix). Green (`1b31f31`): `Tests 43 passed (43)`, lint clean. Refactor (`6fb2a79`): the one-change-at-a-time saving moved from the page into `useDraftChanges`; `Tests 43 passed (43)`, lint clean.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → `Test Files 39 passed (39)`, `Tests 392 passed (392)`, `openspec validate --all --strict` `8 passed, 0 failed`, `skills:check` passes.
- `pnpm test:coverage` → all files 96.37% statements, 90.99% branches, 96.58% functions, 96.69% lines; `features/orders/api` 100% lines, `features/orders/components` 100% lines, `draft-order-page.tsx` 100% lines.
- `pnpm build` → built; Vite still warns that the main chunk (541 kB) is above its 500 kB advice limit.
- `pnpm test:e2e` → `19 passed`, including building an order without WCAG 2.1 A/AA violations on desktop and at 390 px and the order columns apart at 1100 and 1280 px.
- Sideways scroll with reduced motion (found in the PR re-review on 2026-12-06, after the `reducedMotion: "reduce"` E2E setting of S2-07 came in): the `sr-only` label of `QuantityField` is `position: absolute` and no ancestor was positioned, so it escaped the items table's scroll area and widened the page at 390 px; the `ds-fade` transform on `<main>` had contained it by accident. Red: `pnpm exec playwright test e2e/draft-order.spec.ts` → `1 failed | 3 passed` (390 px, horizontal overflow `true`). Green: the `DataTable` scroll area is `relative` (`src/shared/ui/data-table.tsx`), which also protects any other table with positioned content; `e2e/draft-order.spec.ts` → `4 passed`, `pnpm test:e2e` → `19 passed`, `pnpm vitest run src/shared/ui` → `Tests 42 passed (42)`.

## Related artifacts

- Proposal: [`openspec/changes/add-draft-order-screen/proposal.md`](../../openspec/changes/add-draft-order-screen/proposal.md)
- Specification: [`orders` delta](../../openspec/changes/add-draft-order-screen/specs/orders/spec.md)
- Design: [`openspec/changes/add-draft-order-screen/design.md`](../../openspec/changes/add-draft-order-screen/design.md)
- Tasks: [`openspec/changes/add-draft-order-screen/tasks.md`](../../openspec/changes/add-draft-order-screen/tasks.md)
- API: `pta-api` change `add-draft-order` (S2-08)

## Usage

S2-09 adds **Enviar ao ERP** to this screen and can read the draft with `draftQueryOptions` from `features/orders/api`; every change already goes through `useDraftChangeMutation`.

## Implementation notes

- Out of scope: **Enviar ao ERP**, the credit block, and the finance queue (S2-09, S2-10); the Pedidos list (S2-11); changing a line in meters after it was added (the screen edits lines in the ERP unit).
- Meters per roll (100/50/5) come from the API's `roll_lengths` table; changing them is a `pta-api` migration, no web change.
- Postponed: items as cards below 640 px (today the items table scrolls inside its card on phones).
