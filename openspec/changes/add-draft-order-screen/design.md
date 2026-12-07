## Context

The customer profile (S2-07 web) links an active customer to `/pedidos/novo?cliente=<code>`. `pta-api` S2-08 offers `GET /api/v1/products?q=&page=` (20 per page, `metersPerRoll` on roll products), `POST /api/v1/orders` (opens or resumes the customer's draft; `403`, `404`, `409` with the reason), and item changes (`POST …/items` with `quantity` or `meters`, `PATCH` and `DELETE …/items/:productCode`), each answering the whole draft: items at the current list price, total, `credit.availableCents`, `availableAfterCents`, `exceedsByCents`, `savedAt`, and `conversion` with the notice when meters were used; refusals are `422` with a Portuguese `detail`. `features` may not import each other; routing lives in `src/app`.

## Goals / Non-Goals

**Goals:**

- The Novo pedido screen of the prototype on the real API, with the roll choice decided for S2-08 (rolls or meters).

**Non-Goals:**

- Sending, credit block, finance queue, order list, editing lines in meters, API changes.

## Decisions

### 1. A new `features/orders`

`api/` (Zod schemas of the product page and the draft, `fetchProducts`, `openDraft`, `addItem`, `changeItem`, `removeItem`, and the queries and mutations), `components/` (search results, items table, summary), and `lib/` (formatting of the time of the last save). It does not import `features/customers`: the few formatters it needs (`formatBrl`) move to `src/shared/lib/format-money.ts`, which `customers` then uses too.

### 2. Opening the draft is a query keyed by customer

`POST /api/v1/orders` is idempotent for a customer (it resumes the open draft), so the screen opens it with a query (`["orders", "draft", customerCode]`, no retry, no refetch on focus) instead of a mutation fired in an effect, which would run twice in React development mode and complicate loading and error states. Each item mutation writes the returned draft into that query (`setQueryData`), so the screen redraws from one response.

### 3. Server values only

Totals, credit, limits, and the conversion come from the API response; the screen never adds prices itself, so what the seller sees is what the API stored. A change shows "Salvando..." until the response arrives (one round trip on the local network).

### 4. Search while typing, with a pause

The product field searches after a 300 ms pause, from 2 characters, with the text in the query key (`["orders", "products", q]`), so each pause sends at most one request and repeated texts reuse the cache for a minute. The text stays in component state, not in the address: it is a lookup, not a screen to return to.

### 5. Quantity fields

Each result has its own quantity field (and the rolls/meters choice for roll products). The table edits quantities in the ERP unit and saves on blur or Enter; the value is checked on the screen (whole number from 1 to 9,999) before sending, and the API checks it again.

### 6. Route

`/pedidos/novo` is added under `ProtectedRoleRoute` for `VENDEDOR` and `GERENTE` (not `FINANCEIRO`, who reaches `/pedidos` but does not build orders). The menu already marks Pedidos as current on its sub-paths, and the return address after an expired session already accepts `/pedidos/novo?cliente=…` (S2-05).

### 7. Time of the last save

`savedAt` is shown as `HH:MM` in America/Recife with the existing `parseAbsolute`.

## Risks / Trade-offs

- [The S2-07 web pull request is still open] → this branch starts from it; its pull request targets that branch until S2-07 merges.
- [The S2-08 API pull request is not merged yet] → tests use MSW; the manual check runs the API from `feat/s2-08-draft-order-api`.
- [Moving `formatBrl` touches `features/customers`] → a move with the same tests; no behavior change.
