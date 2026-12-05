---
change_id: web-authentication-and-role-routing
date: 2026-12-02
status: shipped
owners: [pta-web]
tags: [authentication, routing, rbac, accessibility, design-system]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/archive/2026-12-04-web-authentication-and-role-routing/
---

# Web Entrar screen and role-based route protection

## Objective

Implement the prototype-aligned **Entrar** screen (`/entrar`), server-backed cookie session hydration via `pta-api`, per-role starting screen redirects with provisional home pages, client-side route protection showing `"Você não tem acesso a esta página"` for unauthorized areas, and session termination via **Sair**.

## Change made

- Extended `src/shared/ui/text-field.tsx` with an optional `trailingAction` slot (for the password visibility toggle) and `src/shared/ui/app-shell.tsx` with `user.signOutDisabled` to prevent duplicate logout requests while sign-out is in flight.
- Added the `src/features/auth/` capability following `DESIGN.md` (dark navy `#081428` + electric gold `#F2B705`, `Barlow` + `Barlow Semi Condensed`, semantic Tailwind tokens only, Brazilian Portuguese copy):
  - `types/auth.ts`: `USER_ROLES`, `AuthenticatedUser`, `PORTAL_ROLE_LABELS`, `ROLE_HOME_ROUTES`, `PORTAL_ROUTE_PERMISSIONS`, `getHomeRouteForRole`, `hasRequiredRole`, and `getUserInitials`.
  - `api/auth-schemas.ts`, `api/auth-api.ts`, and `api/auth-queries.ts`: Zod-validated API contracts for `GET /api/v1/auth/me` (`401` → `null`), `POST /api/v1/auth/login`, and `POST /api/v1/auth/logout`, with TanStack Query cache management under `["auth", "me"]` and no browser storage of session tokens.
  - `components/login-form.tsx`: prototype-aligned dark navy hero + frosted glass **Entrar** card with visible `E-mail` and `Senha` labels, show/hide password toggle (`aria-label` + `aria-pressed`), inline Brazilian Portuguese field validation, loading state, and accessible error `Banner` (`role="alert"`).
  - `components/access-denied-view.tsx`: accessible `403` view using `bg-danger-subtle` + `text-danger` icon styling, `<h1>` `"Você não tem acesso a esta página"`, and a link back to the user's home route.
  - `components/role-placeholder-page.tsx`: reusable provisional home screen component rendered inside `PortalShell` for each of the four roles.
- Added `src/app/api-client.ts` (`createAppApiClient` configuring `credentials: "include"` for `HttpOnly` cookies) and `src/app/api-client-provider.tsx`, wired in `src/app/providers.tsx` with an `onUnauthorized` handler that clears cached session state on `401` from protected API calls.
- Added `src/app/route-guards.tsx` (`RootRedirectRoute`, `PublicOnlyLoginRoute`, `ProtectedRoleRoute`), `src/app/routes/login-page.tsx`, provisional role home routes (`seller-home-page.tsx`, `manager-home-page.tsx`, `finance-home-page.tsx`, `admin-home-page.tsx`), role-aware `src/app/portal-shell.tsx`, and updated `src/app/router.tsx` (removing obsolete static `src/app/routes/home-page.tsx`).
- Added unit, MSW integration, router, provider, and Playwright + axe specs in `src/features/auth/__tests__/*`, `src/app/router.test.tsx`, `src/app/providers.test.tsx`, `src/shared/ui/text-field.test.tsx`, `src/shared/ui/navigation-primitives.test.tsx`, and `e2e/application.spec.ts`.

## Resulting behavior

- Opening `/` redirects unauthenticated visitors to `/entrar` and authenticated users directly to their role's home page.
- Opening `/entrar` displays the prototype-aligned DistriLux hero and frosted **Entrar** card (`E-mail`, `Senha` with show/hide toggle, primary `Entrar` button, no dev quick-login shortcuts). Invalid credentials (`401`) keep the user on `/entrar` with `"E-mail ou senha incorretos"` inside an accessible alert.
- After login (or when already authenticated), each role lands on its provisional starting screen with role-filtered sidebar navigation and real user identity in the footer:
  - `VENDEDOR` → `/clientes` (allowed: `VENDEDOR`, `GERENTE`, `ADMINISTRADOR`)
  - `GERENTE` → `/painel` (allowed: `GERENTE`, `ADMINISTRADOR`)
  - `FINANCEIRO` → `/financeiro` (allowed: `FINANCEIRO`, `ADMINISTRADOR`)
  - `ADMINISTRADOR` → `/admin` (allowed: `ADMINISTRADOR`)
- Visiting a protected route while unauthenticated redirects to `/entrar`.
- Visiting a protected route outside the user's allowed roles displays `"Você não tem acesso a esta página"` with a button back to their own home screen.
- Clicking **Sair** calls `POST /api/v1/auth/logout`, clears the cached session, and redirects to `/entrar`.
- `/prototype/customer-profile` and `/prototype/design-system` remain publicly reachable without login.

## Impact

- **Routes:** Replaces the static welcome `/` screen with session-aware redirection, adds `/entrar`, `/clientes`, `/painel`, `/financeiro`, and `/admin`, and preserves `/prototype/*` and `*` (404).
- **API contract:** Consumes existing `pta-api` `/api/v1/auth/login`, `/api/v1/auth/me`, and `/api/v1/auth/logout` endpoints with `credentials: "include"` (matching `pta-api` ADR-0001).
- **Security:** No session credentials or tokens are stored in JavaScript or web storage; all API payloads are validated with Zod at the `src/features/auth` boundary.
- **Dependencies:** None.

## Validations executed

| Command              | Result                                                                                                                                                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`  | passed — `All matched files use Prettier code style!`                                                                                                                                                                                                      |
| `pnpm verify`        | passed — `tsc --noEmit` (0 errors), `eslint .` (0 errors, boundaries + kebab-case + Fast Refresh), `vitest` (22 test files, 170 tests passed), `openspec validate --all --strict` (2 passed), `skills:check` passed                                        |
| `pnpm test:coverage` | passed — `All files`: `95.33%` Stmts, `89.93%` Branch, `93.95%` Funcs, `95.30%` Lines (`features/auth/components`: `100%` across all metrics; `shared/lib`: `100%` Stmts/Funcs/Lines, `98%+` Branch)                                                       |
| `pnpm build`         | passed — `pnpm typecheck && vite build` (`✓ built in 1.81s`, 234 modules)                                                                                                                                                                                  |
| `pnpm test:e2e`      | partially blocked by host environment — Vite production build/preview and static `/health.json` test passed (`1 passed`); headless Chromium launch failed with missing OS library `libnspr4.so` (requires `playwright install-deps chromium` or CI runner) |

## Related artifacts

- Proposal: `openspec/changes/archive/2026-12-04-web-authentication-and-role-routing/proposal.md`
- Specification: `openspec/specs/auth/spec.md`
- Design: `openspec/changes/archive/2026-12-04-web-authentication-and-role-routing/design.md`
- Tasks: `openspec/changes/archive/2026-12-04-web-authentication-and-role-routing/tasks.md`
- Related ADRs: `docs/adr/0001-design-system.md` (Web ADR-0001), [`docs/adr/0001-authentication-and-session-strategy.md`](https://github.com/citi-onboarding/Distrilux-squad-GM-api/blob/develop/docs/adr/0001-authentication-and-session-strategy.md) (API ADR-0001)

## Usage

1. Start `pta-api` on `http://localhost:3001` with migrated and seeded PostgreSQL users.
2. Start `pta-web` with `pnpm dev` (default `VITE_API_URL=http://localhost:3001`) and open `http://localhost:5173`.
3. Sign in on `/entrar` with any seeded DistriLux user to verify per-role home landing, restricted-route access-denied page, and **Sair** logout.

## Implementation notes

- Provisional home pages (`/clientes`, `/painel`, `/financeiro`, `/admin`) are intentionally lightweight wrappers around `RolePlaceholderPage` so upcoming domain features can replace each route's body without changing guards or navigation wiring.
