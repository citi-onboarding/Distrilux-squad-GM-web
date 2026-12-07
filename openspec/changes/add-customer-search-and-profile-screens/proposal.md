## Why

From 05/12 the DistriLux team uses the portal in the test environment (S2-07, F02/F03). Clientes is still the provisional area of Sprint 1: a seller cannot find a customer or see whether it can buy. `pta-api` now answers the customer search and the customer profile (`add-customer-search-and-profile`, S2-07 API), with the portfolio rule, the available credit, and the overdue receivables computed on the server.

## What Changes

- `/clientes` becomes the customer search: one field that finds by name, code, or CNPJ with or without punctuation; a table with code, legal name, CNPJ, city/state, seller (only for managers and finance), status, and available credit in reais; 50 customers per page with **Anterior** and **Próxima**; the seller sees only their portfolio.
- `/clientes/:code` becomes the customer profile: identification and status, segment, city/state, seller, the credit breakdown (limit − open − overdue = available), the overdue receivables, the portal orders (empty until S2-08), the time of the data, and the risk and call blocks marked "Chega na Sprint 3".
- **Novo pedido** on the profile opens `/pedidos/novo?cliente=<code>` for an active customer (the screen arrives in S2-08) and is disabled with the server's reason for a blocked or inactive customer.
- A customer of another portfolio shows "Este registro é de outra carteira."; an unknown code shows "Cliente não encontrado.".
- The outdated-data warning (S2-03) also appears on the profile.

In scope: the two screens, their API reading in `features/customers`, the routes, and their tests.

Out of scope / non-goals:

- **Atualizar do ERP** on the profile (US-003, another task) and **Subir documento na triagem** (Sprint 3).
- The order screen itself (`/pedidos/novo`, S2-08); until then the link lands on the not-found page.
- Risk and call content (Sprint 3).
- Any change to the API.
- The Sprint 1 prototype page `/prototype/customer-profile`, which stays as it is.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customers`: adds the customer search screen and the customer profile screen that read `pta-api`; the existing requirements of the prototype profile stay unchanged.

## Impact

- **Business:** sellers find their customers and see at once whether an order can go through; managers and finance see every portfolio.
- **Security:** the portfolio rule, the roles, and the credit are decided by the server (`API_V1_ROUTE_POLICIES`, S2-07 API); the web only shows what the API returns and does not cache another portfolio's data. The search text goes only to the API, whose log keeps the path without the query (S2-07 API, decision 8); the web logs nothing about it. The previous session's data is already forgotten on sign-in and **Sair** (S2-05).
- **API contract:** unchanged; uses `GET /api/v1/customers?q=&page=` and `GET /api/v1/customers/:code`.
- **Documentation:** change summary in `docs/changes/add-customer-search-and-profile-screens.md`.
