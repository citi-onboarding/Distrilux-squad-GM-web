## Context

Clientes (`/clientes`) is a provisional area (`PortalSectionPage`) for `VENDEDOR`, `GERENTE`, and `FINANCEIRO`, and it is the seller's home. `features/customers` holds the Sprint 1 prototype profile, which reads a fixture with another data shape; `formatBrl` and `formatCnpj` from its `lib/format-customer.ts` are reusable. The API client (`createApiClient`) validates every response with Zod and throws `ApiError` with the HTTP status; a `401` already clears the session (S2-05). `pta-api` now offers:

- `GET /api/v1/customers?q=&page=` → `{ customers: [{ code, legalName, cnpj, city, state, sellerName, status, availableCents | null }], total, page, pageSize }`, 50 per page, sellers limited to their portfolio.
- `GET /api/v1/customers/:code` → `{ code, legalName, cnpj, city, state, segment, sellerName, status, credit: { limitCents, openCents, overdueCents, availableCents, canOrder, orderBlock: { reason, message } | null }, overdueReceivables: [{ number, installment, dueOn, daysOverdue, amountCents }], portalOrders: [], dataAsOf | null }`; `403` "Este registro é de outra carteira." for another seller's customer, `404` for an unknown code.

## Goals / Non-Goals

**Goals:**

- The search and the profile of S2-07 on the real API, with the prototype's layout.
- Every state handled: loading, empty, error, another portfolio, unknown code.

**Non-Goals:**

- Atualizar do ERP, the order screen, the risk and call content, API changes.

## Decisions

### 1. The search lives in the address

The search text and the page are kept in the address as `?busca=<text>&pagina=<n>` and the search runs when the user presses Enter or **Buscar**, not on every key. Reloading, going back from a profile, and the return after an expired session (`voltar`, S2-05) keep the search, and each search is one request.

Rejected: search while typing, which sends a request per pause and puts partial names in the API traffic for nothing.

### 2. `features/customers/api` reads the API with Zod

`customers-api.ts` (`fetchCustomers`, `fetchCustomerProfile`), `customers-schemas.ts` (Zod for both responses; amounts are integer cents, ADR-0002), and `customers-queries.ts` (query keys `["customers", "list", { busca, pagina }]` and `["customers", "profile", code]`, `staleTime` of one minute, no immediate retry, as the ERP status). The code goes into the path with `encodeURIComponent`. The previous session's customer data is already removed on sign-in and **Sair** (`forgetPreviousSessionData`, S2-05), since these keys are not `auth`.

### 3. The server decides; the web only shows

The portfolio filter, the `403`, the available credit, `canOrder`, and the block reason come from the API. The web hides the Vendedor column for `VENDEDOR` only as presentation, because every row is the seller's own.

### 4. Errors by status

`403` shows "Este registro é de outra carteira." and `404` shows "Cliente não encontrado.", both with a link back to Clientes and without retry. Any other failure shows "Não foi possível carregar os clientes." (or "…carregar este cliente.") with **Tentar novamente**. A contract error (unexpected response) is treated like any other failure.

### 5. Novo pedido

When `credit.canOrder` is true, **Novo pedido** is a link to `/pedidos/novo?cliente=<code>` (S2-08 creates the screen; until then it lands on the not-found page). Otherwise it is a disabled button and `credit.orderBlock.message` is shown as text next to it, so the reason is visible without hover and read by screen readers (`aria-describedby`).

### 6. Routes

`/clientes/:code` is added under `ProtectedRoleRoute` with the same roles as `/clientes`; the menu already marks Clientes as current on sub-paths. `/clientes` replaces the provisional page with the search screen, so the "Área provisória" rule of `portal-navigation` no longer applies to Clientes, as that rule says ("until their screens arrive").

### 7. Times and dates

`dataAsOf` is shown as "Dados de dd/mm/aaaa HH:MM" in America/Recife time with the existing formatter; `null` shows "Dados ainda não sincronizados com o ERP.". `dueOn` (`YYYY-MM-DD`) is shown as `dd/mm/aaaa` without time zone conversion. `daysOverdue` comes from the API.

## Risks / Trade-offs

- [The `Novo pedido` link lands on the not-found page until S2-08] → agreed with the developer on 04/12; S2-08 only adds the route.
- [This work started before S2-05 merged] → the branch was cut from `feat/s2-05-portal-shell` and brought up to date with `develop` after S2-05 merged (PR #1), so the pull request shows only S2-07.
