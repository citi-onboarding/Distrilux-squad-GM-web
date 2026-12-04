## Context

The portal shell exists since Sprint 1: `/entrar` signs in through `pta-api`, `ProtectedRoleRoute` checks the role of each section, `AccessDeniedView` shows "Você não tem acesso a esta página", `PortalShell` holds the menu, the user, **Sair**, and the ERP sync indicator (S2-03). The API client calls `onUnauthorized` on every `401`; `AppProviders` uses it to clear the cached user, except for `/auth/login` and `/auth/me`. `pta-api` expires a session after 8 hours without use (ADR-0001, decision 2) and answers `401` from then on.

What is missing is listed in the proposal: the return to the requested screen, the Sprint 3 state, and two texts.

## Goals / Non-Goals

**Goals:**

- Keep the requested screen through sign-in and through an expired session, safely.
- Show what each Sprint 3 area brings, with the copy from the Sprint 2 plan.
- Fixed sign-in error text and the "Ir para o início" action.

**Non-Goals:**

- New screens, API changes, a session-expired message, or changes to the menu names.

## Decisions

### 1. The requested screen travels in the `voltar` query parameter

Redirects to sign-in become `/entrar?voltar=<path and query>` (for example `/entrar?voltar=%2Fpedidos`). The parameter survives a page reload and works when the expiry is only found on load, through `GET /api/v1/auth/me`.

Rejected: router navigation state, which a reload loses; `sessionStorage`, which outlives the tab's intent and is shared by every tab.

### 2. Only portal screens are accepted as a return address

A pure function in `features/auth` accepts `voltar` only when it is a relative path starting with a single `/`, resolves to the portal's own origin, and its first segment is a portal section (`clientes`, `risco`, …, `sync`), with or without a sub-path such as `/clientes/C0003` for the screens of S2-07. The query string is kept; the fragment is dropped. Anything else (`https://…`, `//host`, `/\host`, encoded variants, unknown paths) is ignored.

This prevents an open redirect from the sign-in page. Rejected: accepting any same-origin path, which would let `/entrar?voltar=/prototype/...` or future non-portal routes through without a reason.

### 3. The role decides after sign-in

After sign-in, or when a signed-in user opens `/entrar?voltar=…`, the accepted screen opens only if the role may open its section (`PORTAL_ROUTE_PERMISSIONS`); otherwise the user lands on the role home. Showing "Você não tem acesso" right after signing in would be confusing when a different person signs in on the same computer.

### 4. Expiry reuses the existing `401` handling

No new timer or session check: the existing `onUnauthorized` clears the cached user when any portal request gets `401`, and the protected route then redirects to `/entrar?voltar=<current screen>`. The `onUnauthorized` logic moves from `AppProviders` into an exported helper of `src/app` so the routing tests build the same client as the application.

Rejected: a client-side 8-hour timer, which would duplicate the server rule and drift from it.

### 5. **Sair** never remembers the screen

Signing out is a deliberate choice, so it lands on `/entrar` without `voltar`, and the next sign-in goes to the role home. The sign-out navigation replaces the redirect that the protected route would make after the user is cleared.

### 6. The Sprint 3 state is data of each section

`src/app/portal-sections.ts` already holds each section's copy; it gains the availability of each section: `sprint3` with its sentence (per role for Clientes em risco), `provisional` for Clientes and Pedidos, and the real screen for Sincronização. `RolePlaceholderPage` gains an optional upcoming state that shows the badge and banner "Chega na Sprint 3" with the sentence, above the list of planned items it already shows.

Two sentences of the plan were adapted for the client, who will read them: Usuários drops "saem do seed" and Carga drops the task id "(S2-12)". The texts still need the manager's confirmation (task description); changing them is a copy edit in one file.

### 7. Fixed sign-in error

A `401` from `POST /api/v1/auth/login` always shows "E-mail ou senha incorretos.", so the screen does not depend on the server's text or language. Other failures keep the existing connection message.

### 8. Forget the previous session's data (review fix)

Only the signed-in user (`["auth", …]`) survives a change of session. On **Sair**, on a `401` of a portal request, and on a successful sign-in, every other query is removed from the cache, so a screen never shows data loaded for another person before its own request returns (the default `staleTime` is 60 seconds). Nothing is cached per user yet, but S2-07 adds the seller's portfolio (RN-08).

Rejected: keying every query by user id, which every future feature would have to remember.

### 9. No outdated-data warning on a Sprint 3 area (review fix)

A Sprint 3 area shows no ERP data, so a warning that "os dados podem estar desatualizados" would only confuse the client. The section keeps its resources in `PORTAL_SECTION_ERP_RESOURCES` for when the real screen arrives; while it is a Sprint 3 area the warning is given no resources.

## Risks / Trade-offs

- [The remembered screen is visible in the address bar] → It is only a portal path chosen by the user; no personal data is put in the URL.
- [A user idle on one screen is redirected only on the next request] → Accepted: without a timer, the expiry is noticed on the next screen opened or tab focus (S2-03 refresh rule), which is the ADR-0001 behavior.
- [Copy of the Sprint 3 areas may change after the manager's review] → One data file, covered by routing tests.

## Migration Plan

Web only; no API or data migration. Old bookmarks of `/entrar` keep working without `voltar`.

## Open Questions

- The manager's confirmation of the "Chega na Sprint 3" sentences.
- A `429` from the sign-in rate limit shows the generic connection message today; a specific message could be a later improvement.
