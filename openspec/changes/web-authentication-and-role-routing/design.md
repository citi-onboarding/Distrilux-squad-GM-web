## Context

See `proposal.md` for motivation. `pta-web` uses React 19, Vite, React Router 7, TanStack Query 5, Zod 4, Tailwind CSS 4, Vitest + Testing Library + MSW, and Playwright + axe. Unidirectional architecture boundaries are enforced by ESLint (`src/app → src/features → src/shared`, no barrel files, kebab-case filenames). The backend (`pta-api`, ADR-0001) authenticates Web clients via an `HttpOnly` cookie (`distrilux_session`) set on `POST /api/v1/auth/login`, verified/renewed on `GET /api/v1/auth/me`, and revoked on `POST /api/v1/auth/logout`.

## Goals / Non-Goals

**Goals:**

- Implement the `src/features/auth` module with injected `ApiClient`, Zod response schemas, TanStack Query session state, prototype-aligned **Entrar** UI, access-denied view, and provisional role home screens.
- Configure browser `ApiClient` with `credentials: "include"` so `HttpOnly` cookies work seamlessly across local dev origins (`http://localhost:5173` → `http://localhost:3001`) and production deployments.
- Guard all portal routes by authentication and role matrix while keeping `/prototype/*` accessible for design-system reference.
- Keep session state strictly in TanStack Query (no duplicated client store, no token persistence in `localStorage`/`sessionStorage`).

**Non-Goals:**

- Building real domain views (customer directory, order builder, commercial dashboard, finance approval queue, user administration).
- Implementing client-side JWT decoding or bearer token storage (Web uses `HttpOnly` cookies exclusively per ADR-0001).
- Adding quick-login developer shortcuts to the **Entrar** screen.

## Decisions

### 1. Cookie-backed session hydration via TanStack Query (`src/features/auth/api/auth-queries.ts`)

- **Decision:** Represent the authenticated user solely as a TanStack Query cache entry under `["auth", "me"]` loaded via `GET /api/v1/auth/me` with `credentials: "include"`. When `GET /api/v1/auth/me` returns HTTP `401` (`ApiError` with `status === 401`), `fetchCurrentUser` resolves to `null` (unauthenticated) rather than throwing, disabling unnecessary error retries (`retry: false` for auth check).
- On successful `POST /api/v1/auth/login`, `useLoginMutation` writes the Zod-validated `user` directly into `queryClient.setQueryData(["auth", "me"], user)` and navigates to `getHomeRouteForRole(user.papel)` (`replace: true`).
- On `POST /api/v1/auth/logout`, `useLogoutMutation` clears the cache (`queryClient.setQueryData(["auth", "me"], null)` and cancels/removes protected queries) and navigates to `/entrar` (`replace: true`). Even if the server responds `401` (already expired session), logout still clears local cache and redirects to `/entrar` cleanly.
- **Alternatives considered:**
  - _Separate React `AuthContext` storing `user` in `useState`:_ Rejected because `AGENTS.md` mandates TanStack Query for remote server state without duplicating query results in a client-state store.
  - _Storing user profile or session flag in `localStorage`:_ Rejected because it creates stale role state across tabs/revocations and risks diverging from the server's authoritative `GET /api/v1/auth/me` response.

### 2. Injectable `ApiClient` context in `src/app/api-client.ts` and `src/app/api-client-provider.tsx`

- **Decision:** Create a lightweight `ApiClientContext` in `src/app/` initialized in `AppProviders` with `createBrowserApiClient({ credentials: "include", onUnauthorized })` (where `onUnauthorized` resets `["auth", "me"]` to `null` whenever a non-login, non-me protected request returns `401`). Route and feature wrappers pass the injected `ApiClient` into `src/features/auth` hooks/functions, keeping `src/features/auth` decoupled from `src/app` and straightforward to test with MSW or custom clients.
- **Alternatives considered:**
  - _Module-level singleton `apiClient` imported directly inside `src/features/auth`:_ Rejected because `AGENTS.md` requires dependency injection of `ApiClient` into feature `api/*.ts` functions and TanStack Query options for isolated testing.

### 3. Route structure, permission matrix, and `PortalShell` integration

- **Decision:** Define the portal route access table in `src/features/auth/types/auth.ts`:
  - `VENDEDOR` home: `/clientes`
  - `GERENTE` home: `/painel`
  - `FINANCEIRO` home: `/financeiro`
  - `ADMINISTRADOR` home: `/admin`
  - Route permissions:
    - `/clientes`: `["VENDEDOR", "GERENTE", "ADMINISTRADOR"]`
    - `/painel`: `["GERENTE", "ADMINISTRADOR"]`
    - `/financeiro`: `["FINANCEIRO", "ADMINISTRADOR"]`
    - `/admin`: `["ADMINISTRADOR"]`
- `PortalShell` accepts an optional `authenticatedUser` + `onSignOut` + `signingOut` prop set (used on all protected routes and the access-denied page). When present, it renders only the sidebar links allowed for that user's role, displays the user's real name, Brazilian Portuguese role label (`Vendedor`, `Gerente`, `Financeiro`, `Administrador`), computed initials, and the **Sair** button wired to logout. When omitted (on `/prototype/customer-profile` and `/prototype/design-system`), `PortalShell` preserves the existing public prototype shell behavior.
- Render the access-denied screen inside `PortalShell` when an authenticated user hits an unauthorized route so they immediately see `"Você não tem acesso a esta página"`, a button back to their role's home route, their authorized sidebar links, and the **Sair** action.
- **Alternatives considered:**
  - _Redirecting unauthorized roles silently to their own home page:_ Rejected because the requirement explicitly specifies displaying `"Você não tem acesso a esta página"`.
  - _Hiding the sidebar completely on the access-denied page:_ Rejected because keeping `PortalShell` lets the user navigate back or sign out naturally while maintaining visual consistency with the rest of the portal.

### 4. Reusable `trailingAction` slot on `TextField` (`src/shared/ui/text-field.tsx`)

- **Decision:** Extend `TextField` with an optional `trailingAction?: ReactNode` prop (reserving right padding when provided) so the **Entrar** password input reuses the tested, accessible `TextField` / `FormField` primitive with a clean `"Mostrar senha"` / `"Ocultar senha"` toggle button.
- **Alternatives considered:**
  - _Hand-rolling a separate `<input>` inside `LoginForm`:_ Rejected because it duplicates focus/error/contrast styling already verified in `src/shared/ui/text-field.tsx`.

### 5. ADR evaluation

- **Decision:** No new ADR is needed. Cookie-based session transport is governed by `pta-api` ADR-0001, visual/accessibility design by `pta-web` ADR-0001, and server-state/DI patterns by `pta-web/AGENTS.md`.

## Risks / Trade-offs

- **Cross-origin cookie behavior in local dev (`localhost:5173` → `localhost:3001`):** Different ports on `localhost` are same-site (`SameSite=Lax` works), and `pta-api` already sets `Access-Control-Allow-Credentials: true` for `http://localhost:5173`. Passing `credentials: "include"` in `createBrowserApiClient` is essential; omitting it would silently drop cookies. → Mitigated by unit tests verifying `credentials: "include"` on `createAppApiClient` and MSW/integration tests asserting cookie flow.
- **Network error during initial `/api/v1/auth/me` check on `/entrar`:** If the API is offline when opening `/entrar`, blocking `/entrar` behind an error state would prevent rendering the login screen. → Mitigated by treating a failed initial session probe as unauthenticated on `/entrar` while still surfacing a clear error alert if the user submits the login form while offline.
- **Existing E2E and router tests on `/`:** `/` previously rendered the static welcome `HomePage` directly; now `/` redirects to `/entrar` (which retains the exact same DistriLux `<h1>` hero heading!). → Mitigated by updating `router.test.tsx`, `providers.test.tsx`, and `e2e/application.spec.ts` to cover the new `/entrar` and `/` redirect flows while preserving `/prototype/*` tests unchanged.
