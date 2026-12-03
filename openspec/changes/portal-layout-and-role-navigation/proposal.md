## Why

The web portal currently exposes only four coarse provisional routes (`/clientes`, `/painel`, `/financeiro`, `/admin`) with a desktop-first sidebar that stacks vertically on narrow mobile screens instead of switching to the prototype's compact header and mobile menu selector. To match the DistriLux usability prototype and design system across every role and on 390 px salesperson devices, the portal needs the complete role-specific menu structure, responsive 390 px shell with zero horizontal overflow, and a resilient not-found experience.

## What Changes

- Align every role's portal menu, labels, display order, home route, and route permission matrix exactly to the DistriLux prototype:
  - `VENDEDOR` (home `/clientes`, label `"Vendedor"`): `Clientes` (`/clientes`), `Clientes em risco` (`/risco`), `Triagem de documentos` (`/importar`), `Meus pedidos` (`/pedidos`).
  - `GERENTE` (home `/painel`, label `"Gerente comercial"`): `Painel do comercial` (`/painel`), `Clientes em risco` (`/risco`), `Contratos e avisos` (`/contratos`), `Clientes` (`/clientes`), `Triagem de documentos` (`/importar`), `Pedidos` (`/pedidos`).
  - `FINANCEIRO` (home `/fila`, label `"Financeiro"`): `Fila do financeiro` (`/fila`), `Pedidos` (`/pedidos`), `Clientes` (`/clientes`), `Painel do comercial` (`/painel`).
  - `ADMINISTRADOR` (home `/usuarios`, label `"Administrador (TI)"`): `Usuários` (`/usuarios`), `Carga do histórico` (`/carga`), `Sincronização com o ERP` (`/sync`).
- Register provisional role-protected screens for all prototype menu routes while enforcing `"Você não tem acesso a esta página"` whenever a role visits a route outside its prototype permissions.
- Update `AppShell` and shared layout views (`LoginForm`, `AccessDeniedView`, `NotFoundPage`, `SyncStatus`, `RolePlaceholderPage`) so viewports down to `390 px` switch from the desktop sidebar to a compact mobile header plus an accessible full-width navigation selector (including **Sair**) with zero horizontal scrolling.
- Upgrade `NotFoundPage` (`"Página não encontrada"`) so authenticated visitors retain their role navigation shell while unauthenticated visitors see the standalone 404 screen, both working cleanly at `390 px`.

## Capabilities

### New Capabilities

- `portal-navigation`: Prototype-aligned role menus, route authorization matrix, responsive 390 px portal shell with mobile navigation selector, and session-aware not-found page.

### Modified Capabilities

<!-- None. Existing openspec/specs/ has no archived specs yet. -->

## Impact

- **Business impact**: Every DistriLux persona sees the exact operational menu and home screen defined in the usability prototype, and salespeople on 390 px phones can navigate the portal cleanly without horizontal scrolling.
- **Security impact**: Enforces least-privilege frontend route access matching the prototype matrix (for example, `ADMINISTRADOR` only sees and accesses IT administration routes `/usuarios`, `/carga`, `/sync`, while `FINANCEIRO` only accesses `/fila`, `/pedidos`, `/clientes`, `/painel`). Server-side enforcement in `pta-api` remains unchanged and authoritative.
- **API contract impact**: None. Reuses the existing `GET /api/v1/auth/me`, `POST /api/v1/auth/login`, and `POST /api/v1/auth/logout` contracts unchanged.
- **In scope**: `pta-web` only (`src/shared/ui/app-shell.tsx`, `src/shared/ui/sync-status.tsx`, `src/features/auth/types/auth.ts`, `src/features/auth/components/*`, `src/app/portal-shell.tsx`, `src/app/portal-sections.ts`, `src/app/router.tsx`, `src/app/routes/*`, unit/integration/E2E tests, and change documentation).
- **Out of scope**: `pta-api`, `pta-mobile`, backend endpoints, database/ERP sync changes, and full business-module implementations inside each provisional route.
