## Context

See `proposal.md` for motivation and scope. `pta-web` already provides `AppShell` (`src/shared/ui/app-shell.tsx`), `PortalShell` (`src/app/portal-shell.tsx`), session/role route guards (`src/app/route-guards.tsx`), and the dark-first design tokens from `/DESIGN.md`. Currently `AppShell` stacks its sidebar vertically on viewports below `lg`, and `PortalShell` + `router.tsx` only expose four coarse routes (`/clientes`, `/painel`, `/financeiro`, `/admin`).

## Goals / Non-Goals

**Goals:**

- Define a single canonical role-menu and route-permission configuration in `src/features/auth/types/auth.ts` matching `NAV` and `PAPEL` from the DistriLux prototype.
- Render a responsive `AppShell` that shows the sticky 248 px sidebar and topbar at `lg+` (`>= 1024 px`) and switches to a compact mobile header plus an accessible full-width `<select>` navigation bar (including `"Sair"`) below `lg`, guaranteeing zero horizontal overflow at `390 px`.
- Register all 10 prototype portal routes with role-based protection and tailored provisional section views via a data-driven section registry (`src/app/portal-sections.ts` + `src/app/routes/portal-section-page.tsx`).
- Upgrade `NotFoundPage` so authenticated users see `"Página não encontrada"` inside their `PortalShell` while unauthenticated visitors see the standalone 404 screen immediately without a blocking spinner.

**Non-Goals:**

- Implementing domain functionality (customer search, order builder, PDF triage, charts, admin tables) inside provisional routes.
- Changing any backend API contract or `pta-api` / `pta-mobile` files.
- Altering public `/prototype/customer-profile` or `/prototype/design-system` routes.

## Decisions

1. **Single source of truth for prototype role menus and route permissions (`src/features/auth/types/auth.ts`)**:
   - Store `ROLE_NAVIGATION_ITEMS` per `UserRole` in exact prototype display order, derive `ROLE_HOME_ROUTES` from each role's first menu entry (`/clientes`, `/painel`, `/fila`, `/usuarios`), and declare `PORTAL_ROUTE_PERMISSIONS` for all 10 routes strictly matching which roles own each route in the prototype.
   - Include a pure helper `isPortalNavItemActive(itemPath, currentPath)` supporting exact matches, nested subpaths (`${itemPath}/...`), and prototype subroute prefixes (`/cliente`, `/novo`, `/pedido`, `/revisao`, `/contrato`).
   - _Alternative rejected_: Duplicating route arrays in `PortalShell` and `router.tsx`, which caused drift in the previous iteration.

2. **Mobile navigation control in `AppShell` (`<select>` bar matching the prototype's `.navm`)**:
   - Below `lg`, hide the desktop `<aside>` (`hidden lg:flex`) and desktop topbar (`hidden lg:flex`) and display a compact `<header className="lg:hidden">` with `BrandMark`, `SyncStatus`, and a full-width accessible `<select>` labeled `"Navegação do portal"` containing every `navItem` plus `"Sair"` when `user?.onSignOut` is provided.
   - When no `navItem` is active (for example on 403 or 404 pages), prepend a disabled placeholder `<option value="">Ir para uma área do portal...</option>` so choosing the first route still triggers `onChange` cleanly.
   - _Alternative rejected_: Building a custom slide-over drawer. The prototype explicitly specifies a direct `<select>` bar at `390 px` (`.navm`) so salespeople can switch areas with one native OS picker tap without extra modal focus-trapping complexity.

3. **Data-driven provisional section page (`src/app/portal-sections.ts` + `src/app/routes/portal-section-page.tsx`)**:
   - Replace the 4 legacy placeholder route files (`seller-home-page.tsx`, `manager-home-page.tsx`, `finance-home-page.tsx`, `admin-home-page.tsx`) with one typed `PortalSectionPage` component and a pure `.ts` metadata module (`portal-sections.ts`) keeping `react-refresh/only-export-components` clean.
   - Adapt role-contextual copy where the prototype does (`"Meus pedidos"` for `VENDEDOR` vs `"Pedidos"` for `GERENTE`/`FINANCEIRO`; own portfolio vs all portfolios on `/clientes` and `/risco`).
   - _Alternative rejected_: Creating 10 separate boilerplate route component files.

4. **Immediate-render, session-aware `NotFoundPage`**:
   - Query `useCurrentUserQuery(apiClient)` inside `NotFoundPage`. When `sessionQuery.data` is available, wrap the 404 card inside `PortalShell` (with active logout handler and link to `getHomeRouteForRole(user.papel)`). Otherwise render the standalone 404 card immediately (linking to `/`) so unauthenticated 404 visits render instantly without a loading flash.
   - _Alternative rejected_: Blocking 404 rendering behind a loading spinner while `/api/v1/auth/me` is in flight.

5. **390 px overflow hardening across shared and auth views**:
   - Add `overflow-x-clip` and `min-w-0` on flex/grid containers in `AppShell`, `LoginForm` (switching `flex-[1_1_440px]` to `flex-[1_1_100%] lg:flex-[1_1_440px]` and responsive padding `px-4 py-8 sm:px-14 sm:py-12` / `p-6 sm:p-9`), `NotFoundPage` (`p-6 sm:p-10`), `AccessDeniedView` (`p-6 sm:p-10`), and `SyncStatus` (`max-w-full text-xs sm:text-[13px]`).

## Risks / Trade-offs

- **Route URL migration (`/financeiro` → `/fila`, `/admin` → `/usuarios`)** → Updates align the web portal with the DistriLux prototype's exact URLs and role boundaries. Existing tests and docs in `pta-web` are updated in this change; `pta-api` does not depend on frontend paths.
- **Dual desktop/mobile DOM regions in `AppShell`** → Using distinct accessible roles/names (`<nav aria-label="Menu principal">` on desktop vs `<select aria-label="Navegação do portal">` on mobile, and `<button aria-label="Sair">` vs `<option value="__sign_out__">Sair</option>`) avoids duplicate role queries in JSDOM tests while CSS `hidden lg:flex` / `lg:hidden` ensures only one layout is active per viewport in real browsers.
- **Playwright Chromium shared library availability on local host** → Host environment may lack `libnspr4.so` for headless Chromium; automated 390 px viewport + axe tests are still added to `e2e/application.spec.ts` for CI/standard environments, and responsive classes/semantics are verified through Vitest + Testing Library + manual CSS audit.
