## 1. SDD

- [x] 1.1 Write the proposal, the `auth` and `portal-navigation` spec deltas, and the design
- [x] 1.2 Run `openspec validate complete-portal-shell --strict`

## 2. Red

- [x] 2.1 Developer writes unit tests for the return address: accepted portal screens with sub-path and query, rejected external, protocol-relative, backslash, encoded, unknown, and empty values, and the role decision after sign-in
- [x] 2.2 Developer writes routing tests: the fixed sign-in error with a different server text; `voltar` kept when a signed-out visitor opens a protected screen; sign-in returns to the requested screen, to the role home for another role's screen and for addresses outside the portal; a signed-in user opening `/entrar?voltar=…`; the finance and administrator homes (`/fila`, `/usuarios`); expiry while on a screen (`401` on a request) and on reopening (`/me` `401`); **Sair** without `voltar`; "Ir para o início"
- [x] 2.3 Developer writes routing tests for the "Chega na Sprint 3" state of every Sprint 3 area, the per-role sentence of Clientes em risco, and "Área provisória" on Clientes and Pedidos
- [x] 2.4 Developer adds a Playwright test with axe for a Sprint 3 area at desktop and `390 px`
- [ ] 2.5 Run the new tests and confirm they fail for the expected reason

## 3. Green

- [ ] 3.1 Implement the return address function and the role decision in `features/auth`
- [ ] 3.2 Keep `voltar` in the protected route redirect, read it on sign-in and in the public sign-in route, and keep **Sair** without it
- [ ] 3.3 Move the `401` handling into an exported helper of `src/app` used by the providers and the tests
- [ ] 3.4 Add the Sprint 3 availability to the sections and the upcoming state to the provisional page; fix the sign-in error and the access-denied action texts
- [ ] 3.5 Run the new tests and confirm they pass

## 4. Refactor

- [ ] 4.1 Tidy names and remove duplication without changing behavior
- [ ] 4.2 Rerun the affected tests and confirm they stay green

## 5. Consolidation

- [ ] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [ ] 5.2 Write `docs/changes/complete-portal-shell.md` from the template with the real validation output, and add it to the index
- [ ] 5.3 Run `openspec validate complete-portal-shell --strict`
