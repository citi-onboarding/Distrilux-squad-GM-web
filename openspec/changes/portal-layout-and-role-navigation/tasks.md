## 1. SDD

- [x] 1.1 Create OpenSpec `proposal.md`, `specs/portal-navigation/spec.md`, `design.md`, and `tasks.md` for `portal-layout-and-role-navigation`
- [x] 1.2 Validate the OpenSpec change with `pnpm spec:validate`

## 2. Red

- [ ] 2.1 Developer writes failing unit tests in `src/shared/ui/navigation-primitives.test.tsx` for the `AppShell` responsive mobile navigation selector (route navigation, `"Sair"` action, disabled state, and inactive-route placeholder option)
- [ ] 2.2 Developer writes failing unit tests in `src/features/auth/__tests__/auth-api.test.ts` verifying exact prototype role menus, labels, order, home routes (`/clientes`, `/painel`, `/fila`, `/usuarios`), active subroute matching, and prototype route permissions
- [ ] 2.3 Developer writes failing integration tests in `src/app/router.test.tsx` covering every role's exact prototype menu (desktop sidebar and mobile selector), navigating all role routes, prototype role access boundaries (`"Você não tem acesso a esta página"`), mobile selector navigation and `"Sair"` logout, and authenticated vs unauthenticated `NotFoundPage`
- [ ] 2.4 Developer adds Playwright E2E tests in `e2e/application.spec.ts` verifying `390 px` viewport width (`scrollWidth <= 390`) and WCAG 2.1 A/AA accessibility on `/entrar`, authenticated portal shell, and `/missing-route`
- [ ] 2.5 Run targeted Vitest suites to confirm the new tests fail before implementation

## 3. Green

- [ ] 3.1 Update `src/shared/ui/app-shell.tsx` and `src/shared/ui/sync-status.tsx` to provide the responsive `390 px` mobile header + accessible mobile navigation selector while preserving the `lg+` sidebar and topbar without horizontal overflow
- [ ] 3.2 Update `src/features/auth/types/auth.ts` with canonical prototype role menus, role labels (`"Administrador (TI)"`), home routes (`/clientes`, `/painel`, `/fila`, `/usuarios`), route permissions, and active subroute matching
- [ ] 3.3 Update `src/app/portal-shell.tsx`, `src/app/portal-sections.ts`, `src/app/routes/portal-section-page.tsx`, and `src/app/router.tsx` to render all prototype role menus and role-protected provisional routes
- [ ] 3.4 Upgrade `src/app/routes/not-found-page.tsx` to be session-aware and harden `390 px` responsive layout in `LoginForm`, `AccessDeniedView`, and `RolePlaceholderPage`
- [ ] 3.5 Run targeted Vitest suites to confirm all tests pass

## 4. Refactor

- [ ] 4.1 Remove obsolete legacy home page boilerplate files and review layout tokens, accessibility semantics, and `react-refresh/only-export-components` boundaries
- [ ] 4.2 Run `pnpm format`, `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`

## 5. Consolidation

- [ ] 5.1 Write `docs/changes/portal-layout-and-role-navigation.md` from `docs/templates/change.md` and update `docs/changes/README.md`
- [ ] 5.2 Mark completed tasks in `tasks.md` and re-run `pnpm spec:validate` and `pnpm format:check`
