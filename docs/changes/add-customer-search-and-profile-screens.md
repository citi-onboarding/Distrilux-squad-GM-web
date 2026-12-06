---
change_id: add-customer-search-and-profile-screens
date: 2026-12-04
status: in-progress
owners: [Tiago Dias Lins]
tags: [web, customers, credit, accessibility]
related_adrs: []
openspec_change: openspec/changes/add-customer-search-and-profile-screens/
---

# Customer search and profile screens (S2-07, web)

## Objective

Replace the provisional Clientes area with the screens of S2-07 (F02/F03): a seller finds a customer by name, code, or CNPJ and sees at once whether an order can go through; managers and finance see every portfolio. The data comes from the `pta-api` endpoints of the same task (`add-customer-search-and-profile`), which already apply the portfolio rule, compute the available credit, and list the overdue receivables.

## Change made

- `src/features/customers/api/`: Zod schemas of `GET /api/v1/customers` and `GET /api/v1/customers/:code` (integer cents, no extra fields), `fetchCustomers` (sends `q` only when there is a search), `fetchCustomerProfile` (code URL-encoded), and the queries (at most one refresh a minute, no automatic retry).
- `src/features/customers/components/`: `CustomerResultsTable` (code link and clickable row, Vendedor column optional), `CustomerProfileView` (identification, credit breakdown, overdue receivables, portal orders, Sprint 3 blocks, **Novo pedido**), `CustomerStatusBadge`, and `CustomerLoadProblem` (refusal with a link back, failure with **Tentar novamente**).
- `src/features/customers/lib/`: `customer-paths.ts` and new formatters (`formatDataAsOf` in Recife time, `formatCalendarDate`, `formatCityState`, `formatCustomerCount`).
- `src/app/routes/customer-search-page.tsx` and `customer-profile-page.tsx`: search kept in the address (`busca`, `pagina`) and limited to the 100 characters the API accepts (`CUSTOMER_SEARCH_MAX_LENGTH`, also applied to an address edited by hand), pages, `403`/`404`/failure states, and the outdated-data warning on both screens.
- `src/shared/ui/text-field.tsx`: optional `maxLength`.
- `src/app/router.tsx`: `/clientes` opens the search and `/clientes/:code` the profile, both for `VENDEDOR`, `GERENTE`, and `FINANCEIRO`.
- Tests: `customers-api.test.ts`, `customer-search.test.tsx`, `customer-profile-screen.test.tsx`, `e2e/customers.spec.ts`, fixtures in `src/app/testing/customer-fixtures.ts` (fictional data); the earlier routing, session, and ERP status tests, and `e2e/application.spec.ts`, answer the customer search they now pass through.

## Resulting behavior

- `/clientes` shows "Buscar por nome, código ou CNPJ (com ou sem pontuação)"; the search runs on Enter or **Buscar**, never while typing, and stays in the address, so reload, back from a profile, and the return after an expired session keep it. The field holds at most 100 characters, the API limit.
- The table shows Código, Razão social, CNPJ formatted, Cidade/UF, Status, and Limite disponível ("—" without credit); Vendedor appears for managers and finance only. A seller reads "Mostrando só a sua carteira."; the others read "Clientes de todas as carteiras.".
- 50 customers per page, with the total, "Página N de M", and **Anterior**/**Próxima**; "Nenhum cliente encontrado na sua busca." or "Nenhum cliente encontrado." when empty.
- `/clientes/C0003` shows the legal name with the status, code, CNPJ, segment, city/state, seller, and "Dados de dd/mm/aaaa HH:MM" (or "Dados ainda não sincronizados com o ERP."), the credit as limit − open − overdue = available, the overdue receivables (or "Nenhum título vencido."), "Nenhum pedido no portal ainda.", and Risco de perda and Ligações marked "Chega na Sprint 3".
- **Novo pedido** opens `/pedidos/novo?cliente=<code>` when the API allows the order (until S2-08 this is the not-found page); otherwise it is disabled and the API's reason is shown next to it and announced as its description.
- Another portfolio shows "Este registro é de outra carteira."; an unknown code "Cliente não encontrado."; any other failure "Não foi possível carregar…" with **Tentar novamente**.

## Impact

- **API contract:** unchanged; uses `GET /api/v1/customers?q=&page=` and `GET /api/v1/customers/:code` of `pta-api` S2-07.
- **Security:** the portfolio, the roles, the credit, and the order block are decided by the server; the Vendedor column is only presentation. The search text goes only to the API (whose log keeps the path without the query); the web logs nothing about it. Customer data is cached under `customers` keys, which `forgetPreviousSessionData` (S2-05) removes on sign-in, **Sair**, and an expired session, so a person signing in on the same browser never sees another portfolio.
- **Navigation:** the "Área provisória" state no longer applies to Clientes, as the `portal-navigation` rule foresaw; Pedidos keeps it until S2-08.

## Validations executed

Run on `feat/s2-07-customers-web` (cut from `feat/s2-05-portal-shell`, later updated with `develop` after S2-05 merged) on 2026-12-04:

- Red: `pnpm vitest run src/features/customers/__tests__/customers-api.test.ts src/app/customer-search.test.tsx src/app/customer-profile-screen.test.tsx` → `Test Files 3 failed (3)`, `Tests 29 failed (29)`: `customers-api` missing, `/clientes` still the provisional area, and `/clientes/:code` on the not-found page.
- Green: the first run gave `Tests 5 failed | 110 passed (115)`, all in `customers-api.test.ts`, because the test built the API client before MSW replaced `fetch` and the requests reached the local API in Docker (`401`); the client is now built per test. Then `pnpm vitest run src/features/customers src/app` → `Test Files 10 passed (10)`, `Tests 115 passed (115)`.
- Refactor: `CustomerLoadProblem` moved to its own file, shared by the search and the profile; the same `115` tests passed again.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → `Test Files 37 passed (37)`, `Tests 339 passed (339)`, `openspec validate --all --strict` `8 passed, 0 failed`, `skills:check` passes.
- `pnpm test:coverage` → all files 96.08% statements, 90.8% branches, 95.53% functions, 96.19% lines; `features/customers/api` 100%, `features/customers/components` 100% lines.
- `pnpm build` → built; Vite still warns that the main chunk is above its 500 kB advice limit.
- `pnpm test:e2e` → `13 passed`, including the search and the profile without WCAG 2.1 A/AA violations and without horizontal overflow on desktop and at 390 px.
- `openspec validate add-customer-search-and-profile-screens --strict` → valid.
- Manual verification on 2026-12-04, with `pnpm dev` against the local `pta-api` in Docker (`feat/s2-07-customers-api`) and four fictional customers from the usability prototype (`C0001`, `C0003`, `C0004`, `C0006`; local database only, never the legacy spreadsheets): the seller sees only her portfolio, `C0003` and `C0004` (the latter's seller written "patricia lins"), without the Vendedor column; `75805171` without punctuation and Enter finds `C0003` and keeps `?busca=` in the address, and `zzz` shows "Nenhum cliente encontrado na sua busca."; the `C0004` profile shows R$ 225.000,00 − R$ 0,00 − R$ 2.424,32 = R$ 222.575,68, receivable 990002 due 20/11/2026 with 14 days overdue, and **Novo pedido** enabled; **← Clientes** keeps the search; `/clientes/C0001` shows "Este registro é de outra carteira." and `/clientes/C9999` "Cliente não encontrado."; the manager sees the four customers with the Vendedor column and "Clientes de todas as carteiras."; the blocked `C0006` shows **Novo pedido** disabled with the ERP block reason; finance opens `C0001`; at 390 px neither screen scrolls sideways (only the table inside its box).
- Review fixes (impartial review before the PR, on 2026-12-05): the search field had no length limit while the API accepts at most 100 characters, so a longer text left the screen on an error that **Tentar novamente** could not clear; the profile loading state and the search placeholder were specified but untested; and the change folder lacked `.openspec.yaml`. Red: `pnpm vitest run src/app/customer-search.test.tsx src/app/customer-profile-screen.test.tsx` → `Tests 2 failed | 30 passed (32)` (the two 100-character tests; the placeholder and loading tests document existing behavior and passed). Green: `Tests 32 passed (32)`. After the fixes: `pnpm format:check` clean; `pnpm verify` → `Test Files 37 passed (37)`, `Tests 342 passed (342)`, `openspec validate --all --strict` `7 passed, 0 failed` (with `complete-portal-shell` archived); `pnpm test:coverage` → 96.09% statements, 90.8% branches, 95.54% functions, 96.2% lines; `pnpm build` built; `pnpm test:e2e` → `13 passed`.
- Layout fix (found on 2026-12-05 while checking S2-08 by hand): between 1024 px and about 1250 px the profile's left column grew to the minimum width of the overdue receivables table and ran under the credit box. Red: `pnpm exec playwright test e2e/customers.spec.ts` → the new check failed at 1100 px (the receivables card ended at 892 px, the credit box began at 728 px) and passed at 1280 px. Green: the left column became `grid-cols-1`, so the table scrolls inside its card. That exposed an axe violation at 390 px (`scrollable-region-focusable`: a scrolling area without links must take focus); Red: `src/shared/ui/data-table.test.tsx` `1 failed | 4 passed (5)`; Green: the `DataTable` scroll area is a labelled group with `tabIndex={0}`. Then `pnpm vitest run src/shared/ui src/app` → `Tests 141 passed (141)` and `pnpm exec playwright test` → `15 passed`.
- Flaky E2E fix (found in the PR review on 2026-12-06): `e2e/application.spec.ts` at 390 px failed about half the runs because axe measured "Nenhum cliente encontrado." while the `ds-fade` entrance animation of `<main>` (0.45 s) was still fading it in (contrast 4.49; the colors themselves pass). `playwright.config.ts` now runs the browser with `reducedMotion: "reduce"`, for which the CSS already turns `ds-fade` off; no product code changed. `pnpm exec playwright test e2e/application.spec.ts e2e/customer-profile.spec.ts --repeat-each=10` → `70 passed`.

## Related artifacts

- Proposal: [`openspec/changes/add-customer-search-and-profile-screens/proposal.md`](../../openspec/changes/add-customer-search-and-profile-screens/proposal.md)
- Specification: [`customers` delta](../../openspec/changes/add-customer-search-and-profile-screens/specs/customers/spec.md)
- Design: [`openspec/changes/add-customer-search-and-profile-screens/design.md`](../../openspec/changes/add-customer-search-and-profile-screens/design.md)
- Tasks: [`openspec/changes/add-customer-search-and-profile-screens/tasks.md`](../../openspec/changes/add-customer-search-and-profile-screens/tasks.md)
- API: `pta-api` change `add-customer-search-and-profile` (S2-07)

## Usage

S2-08 creates `/pedidos/novo` and reads the customer from `?cliente=<code>`; the profile already links to it. A screen that needs a customer's data can reuse `customerProfileQueryOptions` from `features/customers/api`.

## Implementation notes

- Out of scope here: **Atualizar do ERP** on the profile (US-003) and **Subir documento na triagem** (Sprint 3).
- The Sprint 1 prototype (`/prototype/customer-profile`) stays as it was, with its own data shape.
