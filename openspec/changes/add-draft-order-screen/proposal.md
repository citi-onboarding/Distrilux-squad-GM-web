## Why

Building an order is what the client will test most in the test week (S2-08, F08, US-005). The customer profile already opens `/pedidos/novo?cliente=<code>` (S2-07 web), which still lands on the not-found page, and `pta-api` now stores draft orders with the product search, the roll conversion, and the live total and credit (`add-draft-order`, S2-08 API).

## What Changes

- `/pedidos/novo?cliente=<code>` opens the customer's draft (new or resumed) for `VENDEDOR` and `GERENTE`, with "← <customer>" back to the profile, "Novo pedido · <customer>", and "Rascunho #<id> salvo automaticamente às HH:MM".
- Product search while typing (from 2 characters): active products with code, description, unit, and list price; each result adds a whole quantity, and a roll product can be added in rolls or in meters.
- A conversion from meters shows the notice to pass on to the customer (for example "350 m viram 4 rolos (400 m).").
- "Itens do pedido (n/50)": code, product, unit, list price, quantity (editable, whole numbers above zero), subtotal, and remove; a product no longer active is marked.
- A summary with the available credit, the order total, and the available after the order, in red with how much it passes when above; recalculated on every change.
- **Salvar rascunho e sair** returns to the customer profile; every change is already saved.
- Refusals from the API are shown in Portuguese: another portfolio, unknown customer, a customer who may not order, 50 items, inactive product, quantity above 9,999.

In scope: the screen, its route, the API reading in a new `features/orders`, and tests.

Out of scope / non-goals:

- **Enviar ao ERP**, the credit block, and the finance queue (S2-09, S2-10).
- The order list of the Pedidos area (S2-11), which keeps its provisional state.
- Changing a line in meters after it was added (the API accepts it; the screen edits lines in the ERP unit).
- Any API change.

## Capabilities

### New Capabilities

- `orders`: the Novo pedido screen.

### Modified Capabilities

None.

## Impact

- **Business:** the seller builds the order with ERP codes and prices, sees whether it fits the credit while building it, and can leave and come back.
- **Security:** roles, portfolio, prices, credit, and limits are decided by the server; the screen only shows what the API returns. The product search text goes only to the API, which logs the path without it. Draft data is cached under non-`auth` keys, forgotten on sign-in, **Sair**, and an expired session (S2-05).
- **API contract:** unchanged; uses `GET /api/v1/products`, `POST /api/v1/orders`, `POST /api/v1/orders/:id/items`, `PATCH` and `DELETE /api/v1/orders/:id/items/:productCode`.
- **Documentation:** change summary in `docs/changes/add-draft-order-screen.md`.
