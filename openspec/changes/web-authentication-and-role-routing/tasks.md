## 1. SDD

- [x] 1.1 Create proposal, `auth` delta specification, design, and task breakdown under `openspec/changes/web-authentication-and-role-routing/`
- [x] 1.2 Validate OpenSpec artifacts strictly with `pnpm spec:validate`

## 2. Red

- [x] 2.1 Developer writes failing unit tests in `src/shared/ui/text-field.test.tsx` and `src/shared/ui/navigation-primitives.test.tsx` covering `TextField` `trailingAction` rendering and `AppShell` `Sair` button behavior
- [x] 2.2 Developer writes failing unit and MSW-backed tests in `src/features/auth/__tests__/auth-api.test.ts` covering `GET /api/v1/auth/me` (200 and 401 -> `null`), `POST /api/v1/auth/login` (200 and 401 `"E-mail ou senha incorretos"`), `POST /api/v1/auth/logout` (204), Zod response validation, and role helpers
- [x] 2.3 Developer writes failing UI integration tests in `src/features/auth/__tests__/login-form.test.tsx` covering the prototype-aligned **Entrar** screen (`E-mail`, `Senha`, show/hide password toggle, `Entrar` button, inline empty/invalid field validation, `"E-mail ou senha incorretos"` error banner, loading state)
- [x] 2.4 Developer writes failing route and session flow tests in `src/app/router.test.tsx` and `src/app/providers.test.tsx` covering `/` redirect when unauthenticated/authenticated, `/entrar` redirect when already authenticated, login landing per role (`VENDEDOR` → `/clientes`, `GERENTE` → `/painel`, `FINANCEIRO` → `/financeiro`, `ADMINISTRADOR` → `/admin`), protected route redirect to `/entrar` when unauthenticated, access-denied message `"Você não tem acesso a esta página"` for unauthorized roles, allowed secondary role access (`/clientes` for `GERENTE`, all for `ADMINISTRADOR`), role-filtered sidebar navigation, **Sair** ending the session and redirecting to `/entrar`, `credentials: "include"`, and public access to `/prototype/*`
- [x] 2.5 Developer updates `e2e/application.spec.ts` with Playwright + axe tests covering `/entrar` WCAG 2.1 A/AA accessibility, `/` redirect to `/entrar`, and `/prototype/*` reachability
- [x] 2.6 Run the narrow Vitest command and confirm every new test fails before writing production code

## 3. Green

- [x] 3.1 Add optional `trailingAction` slot to `src/shared/ui/text-field.tsx` and optional `signOutDisabled` state to `src/shared/ui/app-shell.tsx`
- [x] 3.2 Implement `src/features/auth/` (`types/auth.ts`, `api/auth-schemas.ts`, `api/auth-api.ts`, `api/auth-queries.ts`, `components/login-form.tsx`, `components/access-denied-view.tsx`, `components/role-placeholder-page.tsx`)
- [x] 3.3 Implement `src/app/api-client.ts`, `src/app/api-client-provider.tsx` (`credentials: "include"`), `src/app/route-guards.tsx`, `src/app/routes/login-page.tsx`, provisional role home routes (`seller-home-page.tsx`, `manager-home-page.tsx`, `finance-home-page.tsx`, `admin-home-page.tsx`), dynamic role-aware `src/app/portal-shell.tsx`, updated `src/app/router.tsx`, and updated `src/app/providers.tsx`
- [x] 3.4 Run the narrow Vitest command and confirm all new and existing tests pass

## 4. Refactor

- [x] 4.1 Split `api-client.ts` and `api-client-provider.tsx` for React Fast Refresh compliance and tidy route guard/test helpers without changing observable behavior
- [x] 4.2 Re-run the affected Vitest suites and verify everything stays green

## 5. Consolidation

- [x] 5.1 Run full verification gates: `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e` (documenting host `libnspr4.so` limitation honestly)
- [x] 5.2 Create `docs/changes/web-authentication-and-role-routing.md` from `docs/templates/change.md` with real command outputs and update `docs/changes/README.md`
- [ ] 5.3 Validate OpenSpec strictly (`pnpm spec:validate`) and await explicit user confirmation before archiving
