## Why

The web portal currently renders a static prototype landing page on `/` with hardcoded user metadata in `PortalShell` and no session authentication, login flow, role-based route guards, access-denied handling, or logout behavior. Implementing the prototype-aligned **Entrar** screen and role-based route protection connected to `pta-api` enables each of the four DistriLux roles to sign in, land on their dedicated starting screen, stay blocked from unauthorized areas, and end their session cleanly.

## What Changes

- Add the `auth` feature (`src/features/auth`) encapsulating Zod-validated API contracts (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`), TanStack Query session state and mutations over a shared browser `ApiClient` configured with `credentials: "include"`, role-to-home-route mapping, and UI components.
- Implement the **Entrar** screen at `/entrar` matching the DistriLux portal prototype (dark navy hero backdrop + frosted glass card) with accessible `E-mail` and `Senha` inputs, a password visibility toggle, primary `Entrar` submit action with loading feedback, client validation for empty/invalid fields, and an accessible error banner surfacing `"E-mail ou senha incorretos"` on HTTP `401` (or an accessible generic error on connectivity/server failure).
- Add session-aware routing and client-side role guards in `src/app`:
  - `/` redirects unauthenticated visitors to `/entrar` and authenticated users to their role's home route.
  - `/entrar` redirects already-authenticated users to their role's home route.
  - Protected provisional role home routes inside the authenticated portal shell (`PortalShell` displaying the authenticated user's name, Portuguese role label, initials, role-filtered navigation items, and working **Sair** button):
    - `/clientes` — home route for `VENDEDOR`; allowed roles: `VENDEDOR`, `GERENTE`, `ADMINISTRADOR`.
    - `/painel` — home route for `GERENTE`; allowed roles: `GERENTE`, `ADMINISTRADOR`.
    - `/financeiro` — home route for `FINANCEIRO`; allowed roles: `FINANCEIRO`, `ADMINISTRADOR`.
    - `/admin` — home route for `ADMINISTRADOR`; allowed roles: `ADMINISTRADOR`.
  - Unauthenticated visits to any protected route redirect to `/entrar`.
  - Authenticated visits to a protected route outside the user's allowed roles render an accessible access-denied screen displaying the exact text `"Você não tem acesso a esta página"` and a link back to the user's home route.
  - Clicking **Sair** calls `POST /api/v1/auth/logout`, clears the cached session, and redirects to `/entrar`.
  - Keep `/prototype/customer-profile` and `/prototype/design-system` publicly accessible without login for design system reference.
- Add automated unit, integration (Vitest + Testing Library + MSW), router, and Playwright + axe accessibility tests covering the **Entrar** screen, per-role login redirects, unauthorized-page handling, and logout flow.

In scope: `src/features/auth/*`, `src/app` session/route guards, **Entrar** page (`/entrar`), provisional role home pages (`/clientes`, `/painel`, `/financeiro`, `/admin`), access-denied page (`"Você não tem acesso a esta página"`), dynamic `PortalShell` user/nav/logout integration, `credentials: "include"` API client wiring, and Vitest/MSW/Playwright tests.

Out of scope / Non-goals: real domain screens (customer list, commercial dashboard, finance approval queue, admin user management), ERP data fetching, password reset or self-registration, storing session tokens in `localStorage`/`sessionStorage`, quick-login dev buttons on the **Entrar** screen, or changes to `pta-mobile`.

## Capabilities

### New Capabilities

- `auth`: Web portal sign-in (**Entrar**), server-backed cookie session hydration, role-based landing redirects, client-side route permission enforcement with access-denied feedback, and session termination (**Sair**).

### Modified Capabilities

## Impact

- **Business:** Unlocks authenticated web portal entry for all four DistriLux user roles (`VENDEDOR`, `GERENTE`, `FINANCEIRO`, `ADMINISTRADOR`) with provisional role starting screens ready to be replaced by real domain modules in upcoming sprints.
- **Security:** Uses server-managed `HttpOnly` session cookies (`credentials: "include"`) per `pta-api` ADR-0001; browser JavaScript never stores or reads session tokens, and client-side route guards strictly complement server-side RBAC without replacing it. All external API payloads are validated with Zod at the `src/features/auth` boundary.
- **API contract:** Consumes existing `pta-api` endpoints `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, and `POST /api/v1/auth/logout` with no breaking API changes.
- **Code:** `src/features/auth/*`, `src/app/providers.tsx`, `src/app/router.tsx`, `src/app/portal-shell.tsx`, `src/app/routes/*`, `e2e/*`, and accompanying test files.
- **Dependencies:** None.
- **Documentation:** OpenSpec artifacts under `openspec/changes/web-authentication-and-role-routing/` and change summary in `docs/changes/web-authentication-and-role-routing.md` during Consolidation.
