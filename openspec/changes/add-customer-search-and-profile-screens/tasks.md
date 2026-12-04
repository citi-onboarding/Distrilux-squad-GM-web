## 1. SDD

- [x] 1.1 Write the proposal, the `customers` spec delta, and the design
- [x] 1.2 Run `openspec validate add-customer-search-and-profile-screens --strict`

## 2. Red

- [x] 2.1 Developer writes unit tests for the response schemas and the API functions (path, query, encoded code, integer cents)
- [x] 2.2 Developer writes screen tests for the search: list per role (Vendedor column), search by Enter and Buscar kept in the address, pages, empty results, loading, error with retry, row opens the profile
- [x] 2.3 Developer writes screen tests for the profile: identification and status, credit breakdown, overdue receivables and their empty state, portal orders empty, data time and never synchronized, Sprint 3 blocks, Novo pedido enabled and disabled with the reason, another portfolio, unknown code, error with retry, outdated-data warning
- [x] 2.4 Developer adds a Playwright test with axe for the search and the profile at desktop and `390 px`
- [ ] 2.5 Run the new tests and confirm they fail for the expected reason

## 3. Green

- [ ] 3.1 Implement the schemas, the API functions, and the queries in `features/customers/api`
- [ ] 3.2 Implement the search screen and the profile screen in `features/customers/components`
- [ ] 3.3 Add `/clientes/:code` and replace the provisional Clientes page in the router
- [ ] 3.4 Run the new tests and confirm they pass

## 4. Refactor

- [ ] 4.1 Tidy names and remove duplication without changing behavior
- [ ] 4.2 Rerun the affected tests and confirm they stay green

## 5. Consolidation

- [ ] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [ ] 5.2 Write `docs/changes/add-customer-search-and-profile-screens.md` from the template with the real validation output, and add it to the index
