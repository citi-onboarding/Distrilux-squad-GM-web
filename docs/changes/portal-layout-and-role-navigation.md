---
change_id: portal-layout-and-role-navigation
date: 2026-12-02
status: shipped
owners: [Distrilux-squad-GM]
tags: [web, layout, navigation, responsive, accessibility]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/archive/2026-12-04-portal-layout-and-role-navigation/
---

# Portal layout with prototype role menus, 390 px responsiveness, and not-found page

## Objective

Align the DistriLux web portal layout with the usability prototype and design system by providing each role's exact navigation menu and route permissions, switching cleanly to a compact mobile header and navigation selector at `390 px` without horizontal scrolling, and serving a session-aware `"Página não encontrada"` screen.

## Change made

- Defined canonical prototype role menus (`ROLE_NAVIGATION_ITEMS`), role labels (`"Administrador (TI)"`), home routes (`/clientes`, `/painel`, `/fila`, `/usuarios`), route permissions (`PORTAL_ROUTE_PERMISSIONS`), and active subroute matching (`isPortalNavItemActive`) in `src/features/auth/types/auth.ts`.
- Updated `src/shared/ui/app-shell.tsx` and `src/shared/ui/sync-status.tsx` to hide the `248 px` desktop sidebar and topbar below `lg` (`< 1024 px`) and display a compact mobile header with `BrandMark`, `SyncStatus`, and an accessible full-width `<select>` navigation bar (`Navegação do portal`) containing every role menu item plus `"Sair"`, with `overflow-x-clip` and `min-w-0` safeguards.
- Hardened `src/features/auth/components/login-form.tsx`, `src/features/auth/components/access-denied-view.tsx`, and `src/features/auth/components/role-placeholder-page.tsx` for `390 px` viewports with zero horizontal overflow.
- Replaced the four legacy placeholder home pages with `src/app/portal-sections.ts`, `src/app/routes/portal-section-page.tsx`, and all 10 role-protected prototype routes in `src/app/router.tsx`, wired through `src/app/portal-shell.tsx`.
- Upgraded `src/app/routes/not-found-page.tsx` so authenticated visitors see `"Página não encontrada"` inside their role `PortalShell` (with a link to their role home route and working `"Sair"`), while unauthenticated visitors see the standalone 404 screen immediately.
- Added unit, router integration, and Playwright `390 px` viewport + axe E2E coverage in `src/shared/ui/navigation-primitives.test.tsx`, `src/features/auth/__tests__/auth-api.test.ts`, `src/app/router.test.tsx`, and `e2e/application.spec.ts`.

## Resulting behavior

- **`VENDEDOR`** lands on `/clientes`, displays `"Vendedor"`, and sees: `Clientes` (`/clientes`), `Clientes em risco` (`/risco`), `Triagem de documentos` (`/importar`), and `Meus pedidos` (`/pedidos`).
- **`GERENTE`** lands on `/painel`, displays `"Gerente comercial"`, and sees: `Painel do comercial` (`/painel`), `Clientes em risco` (`/risco`), `Contratos e avisos` (`/contratos`), `Clientes` (`/clientes`), `Triagem de documentos` (`/importar`), and `Pedidos` (`/pedidos`).
- **`FINANCEIRO`** lands on `/fila`, displays `"Financeiro"`, and sees: `Fila do financeiro` (`/fila`), `Pedidos` (`/pedidos`), `Clientes` (`/clientes`), and `Painel do comercial` (`/painel`).
- **`ADMINISTRADOR`** lands on `/usuarios`, displays `"Administrador (TI)"`, and sees: `Usuários` (`/usuarios`), `Carga do histórico` (`/carga`), and `Sincronização com o ERP` (`/sync`).
- Visiting any route outside a role's prototype permissions displays `"Você não tem acesso a esta página"` with a link back to the user's home route.
- On viewports below `lg` (including `390 px`), the portal displays a compact header plus a full-width navigation selector (including `"Sair"`) without horizontal scrolling.
- Visiting any unknown route renders `"Página não encontrada"` inside the user's role shell when authenticated or standalone when unauthenticated.

## Impact

- Scoped strictly to `pta-web`; no changes to `pta-api`, `pta-mobile`, or backend API contracts.
- Role home routes for `FINANCEIRO` and `ADMINISTRADOR` moved from provisional `/financeiro` and `/admin` to the prototype routes `/fila` and `/usuarios`.
- Public prototype routes `/prototype/customer-profile` and `/prototype/design-system` remain accessible without login.

## Validations executed

- `pnpm format:check` (in `pta-web`): passed — all matched files use Prettier code style.
- `pnpm verify` (in `pta-web`): passed — `tsc --noEmit`, `eslint .`, `vitest run` (22 test files, 184 tests passed), `openspec validate --all --strict --no-interactive` (3/3 passed), and `skills:check` passed.
- `pnpm test:coverage` (in `pta-web`): passed — 95.46% statements, 90.53% branches, 94.23% functions, 95.40% lines (`portal-shell.tsx` and `router.tsx` at 100%, `auth.ts` at 96.15%, `app-shell.tsx` at 92.85%).
- `pnpm build` (in `pta-web`): passed — production Vite bundle built in 715 ms.
- `pnpm test:e2e` (in `pta-web`): Vite build, preview server, and `/health.json` test passed (1/7); the 6 browser-launched Chromium tests failed locally because the host OS is missing `libnspr4.so` (`error while loading shared libraries: libnspr4.so: cannot open shared object file`).

## Related artifacts

- Proposal: [proposal.md](../../openspec/changes/archive/2026-12-04-portal-layout-and-role-navigation/proposal.md)
- Specification: [spec.md](../../openspec/specs/portal-navigation/spec.md)
- Design: [design.md](../../openspec/changes/archive/2026-12-04-portal-layout-and-role-navigation/design.md)
- Tasks: [tasks.md](../../openspec/changes/archive/2026-12-04-portal-layout-and-role-navigation/tasks.md)
- Design System ADR: [0001-design-system.md](../adr/0001-design-system.md)

## Usage

Sign in at `/entrar` with any seeded DistriLux role (`VENDEDOR`, `GERENTE`, `FINANCEIRO`, or `ADMINISTRADOR`) to navigate through that role's prototype menu on desktop (`>= 1024 px`) or via the `"Navegação do portal"` mobile selector at `390 px`. Visit any nonexistent path to test `"Página não encontrada"`.

## Implementation notes

- Running the Playwright Chromium E2E suite (`pnpm test:e2e`) requires OS Chromium libraries (`libnspr4`, `libnss3`, etc.) installed on the runner (for example via `pnpm exec playwright install-deps chromium` in CI).
