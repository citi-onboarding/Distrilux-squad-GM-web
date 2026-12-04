## 1. SDD

- [x] 1.1 Write the proposal, the `auth` and `portal-navigation` spec deltas, and the design
- [x] 1.2 Run `openspec validate complete-portal-shell --strict`

## 2. Red

- [x] 2.1 Developer writes unit tests for the return address: accepted portal screens with sub-path and query, rejected external, protocol-relative, backslash, encoded, unknown, and empty values, and the role decision after sign-in
- [x] 2.2 Developer writes routing tests: the fixed sign-in error with a different server text; `voltar` kept when a signed-out visitor opens a protected screen; sign-in returns to the requested screen, to the role home for another role's screen and for addresses outside the portal; a signed-in user opening `/entrar?voltar=…`; the finance and administrator homes (`/fila`, `/usuarios`); expiry while on a screen (`401` on a request) and on reopening (`/me` `401`); **Sair** without `voltar`; "Ir para o início"
- [x] 2.3 Developer writes routing tests for the "Chega na Sprint 3" state of every Sprint 3 area, the per-role sentence of Clientes em risco, and "Área provisória" on Clientes and Pedidos
- [x] 2.4 Developer adds a Playwright test with axe for a Sprint 3 area at desktop and `390 px`
- [x] 2.5 Run the new tests and confirm they fail for the expected reason

## 3. Green

- [x] 3.1 Implement the return address function and the role decision in `features/auth`
- [x] 3.2 Keep `voltar` in the protected route redirect, read it on sign-in and in the public sign-in route, and keep **Sair** without it
- [x] 3.3 Move the `401` handling into an exported helper of `src/app` used by the providers and the tests
- [x] 3.4 Add the Sprint 3 availability to the sections and the upcoming state to the provisional page; fix the sign-in error and the access-denied action texts
- [x] 3.5 Run the new tests and confirm they pass

## 4. Refactor

- [x] 4.1 Tidy names and remove duplication without changing behavior
- [x] 4.2 Rerun the affected tests and confirm they stay green

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/complete-portal-shell.md` from the template with the real validation output, and add it to the index
- [x] 5.3 Run `openspec validate complete-portal-shell --strict`

## 6. Review fixes

- [x] 6.1 Update the specs, the proposal, and the design: the session lives only in the cookie, the previous session's data is forgotten, and Sprint 3 areas show no outdated-data warning
- [x] 6.2 Developer writes tests: no web storage after sign-in; screen data forgotten on Sair, on expiry, and on sign-in; no warning on a Sprint 3 area with stale data
- [x] 6.3 Run the new tests and confirm they fail for the expected reason (the web storage test documents existing behavior and passes)
- [x] 6.4 Forget the screen data on sign-out, expiry, and sign-in, and give Sprint 3 areas no warning resources
- [ ] 6.5 Run the affected tests, `pnpm verify`, and `pnpm test:e2e`, and update the change summary and the PR description
