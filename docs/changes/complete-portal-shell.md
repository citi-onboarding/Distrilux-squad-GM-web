---
change_id: complete-portal-shell
date: 2026-12-04
status: shipped
owners: [Tiago Dias Lins]
tags: [web, auth, portal-navigation, session, accessibility]
related_adrs: []
openspec_change: openspec/changes/archive/2026-12-05-complete-portal-shell/
---

# Portal shell: return to the requested screen and Sprint 3 areas (S2-05)

## Objective

Complete the portal shell the DistriLux team navigates in the test week (S2-05, F06). Sign-in, role menus, role landing, access denied, and the ERP sync indicator already existed (Sprint 1 and S2-03). Missing: the return to the requested screen after sign-in or an expired session, a state that tells what each Sprint 3 area brings, the fixed sign-in error "E-mail ou senha incorretos.", and the "Ir para o início" action. The `auth` spec also still listed the Sprint 1 routes `/financeiro` and `/admin`.

## Change made

- `src/features/auth/lib/return-route.ts`: `readReturnRoute` accepts only a path of this site whose first segment is a portal section (query kept, fragment dropped; `https://…`, `//host`, backslashes, and unknown paths rejected); `resolveSignInDestination` opens it only when the role may, otherwise the role home; `buildSignInPath` builds `/entrar?voltar=…`.
- `src/app/api-client.ts`: `createPortalApiClient` holds the existing `401` handling (clear the cached user), moved from `providers.tsx` so the tests build the same client.
- `src/app/route-guards.tsx`: without a user, the protected route goes to `/entrar?voltar=<current screen>`, or to `/entrar` when the user is signing out; a signed-in user on `/entrar?voltar=…` goes to the resolved destination.
- `src/app/use-sign-in-destination.ts`: the destination hook shared by the sign-in page and the public sign-in route.
- `src/app/routes/login-page.tsx`: goes to the resolved destination after sign-in; a `401` always shows "E-mail ou senha incorretos.".
- `src/app/portal-sections.ts` and `routes/portal-section-page.tsx`: the availability of each section; `RolePlaceholderPage` gains the "Chega na Sprint 3" state.
- `AccessDeniedView`: "Ir para o início".
- `src/features/auth/api/auth-queries.ts`: `forgetPreviousSessionData` removes every cached query but the signed-in user's; it runs on sign-in, on **Sair**, and on a `401` of a portal request (review fix).
- `routes/portal-section-page.tsx`: a Sprint 3 area gives the outdated-data warning no resources (review fix).
- Tests: `return-route.test.ts`, `session-return.test.tsx`, `sprint-3-areas.test.tsx`, `e2e/sprint-3-areas.spec.ts`, and shared fixtures in `src/app/testing/portal-fixtures.ts`.
- OpenSpec: the five web changes of Sprint 1, S2-02, and S2-03 archived first (separate commit); the `auth` requirements with the old routes replaced.

## Resulting behavior

- A signed-out visit to `/pedidos` opens `/entrar?voltar=%2Fpedidos`; after signing in, `/pedidos` opens. The same happens when a request gets `401` because the session expired (8 hours without use), and when the portal is reopened after the expiry.
- A requested screen of another role, or an address outside the portal, leads to the role home without the access-denied page.
- **Sair** goes to `/entrar` without `voltar`; the next sign-in lands on the role home.
- Sprint 3 areas show "Chega na Sprint 3" with a sentence from the Sprint 2 plan:

  | Area                  | Sentence                                                                  |
  | --------------------- | ------------------------------------------------------------------------- |
  | Triagem de documentos | O agente lê os PDFs dos clientes.                                         |
  | Clientes em risco     | Lista de risco e registro da ligação. (vendedor)                          |
  |                       | Clientes com risco alto e quem ligou. (gerente)                           |
  | Painel do comercial   | Faturamento da semana, atrasos e evolução mensal.                         |
  | Contratos e avisos    | Contratos e avisos de renovação.                                          |
  | Fila do financeiro    | Aprovar ou recusar pedidos barrados.                                      |
  | Usuários              | Cadastrar acessos. Nesta sprint, os acessos são criados pela equipe.      |
  | Carga do histórico    | Os dados do histórico já entram no banco; a tela do relatório vem depois. |

- Clientes and Pedidos keep "Área provisória" ("Página inicial provisória" on the role home); Sincronização com o ERP keeps its real screen.
- On **Sair**, on an expired session, and on sign-in, the data loaded in the previous session is forgotten; only the signed-in user is kept. The session lives only in the HTTP-only cookie, never in web storage.
- A Sprint 3 area never shows the outdated-data warning, since it shows no ERP data yet.
- Menu names stay as in the prototype ("Triagem de documentos", "Meus pedidos", "Painel do comercial", "Sincronização com o ERP").

## Impact

- **API contract:** unchanged (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`).
- **Security:** the return address is limited to portal screens, so the sign-in page is not an open redirect; a remembered screen opens only for a role that may open it; the server keeps enforcing roles. A person who signs in on the same browser never sees data loaded for someone else (ahead of the customer screens of S2-07, RN-08). No timer is added, so ADR-0001's 8-hour inactivity expiration keeps working. No personal data goes into the URL.
- **Copy:** the Usuários and Carga sentences were adapted from the plan for the client (no "seed", no task id) and still need the manager's confirmation.

## Validations executed

Run on `feat/s2-05-portal-shell` on 2026-12-04:

- Red: `pnpm vitest run src/features/auth src/app` → `Test Files 4 failed | 5 passed (9)`, `Tests 33 failed | 44 passed (77)`: `return-route` missing, `createPortalApiClient` missing (10 tests), no "Chega na Sprint 3" (9 tests), and the access-denied action still "Voltar para minha página inicial" (14 cases). `pnpm exec playwright test e2e/sprint-3-areas.spec.ts` could not start because `tsc` failed on the missing module.
- Green: `pnpm typecheck && pnpm lint` clean; `pnpm vitest run src/features/auth src/app` → `Test Files 9 passed (9)`, `Tests 101 passed (101)`; `pnpm exec playwright test e2e/sprint-3-areas.spec.ts` → `2 passed`.
- Refactor: the sign-in destination hook and the shared routing fixtures; typecheck and lint clean and the same `101` tests passed again.
- Review fixes (impartial review before the PR): the "no session token in web storage" scenario had no test; the cache kept the previous session's data, which would let a seller see another seller's portfolio once S2-07 caches customers; and Sprint 3 areas showed the outdated-data warning. Red: `pnpm vitest run src/app/session-return.test.tsx src/app/sprint-3-areas.test.tsx` → `Tests 4 failed | 21 passed (25)` (the web storage test documents existing behavior and passed). Green: `Tests 25 passed (25)`.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` (after the review fixes) → `Test Files 34 passed (34)`, `Tests 305 passed (305)`, `openspec validate --all --strict` `7 passed, 0 failed`, `skills:check` passes.
- `pnpm test:coverage` (before the review fixes) → `Tests 301 passed (301)`; all files 95.83% statements, 91.32% branches, 94.75% functions, 95.84% lines; `features/auth/lib` 95.45% lines.
- `pnpm build` (before the review fixes) → built; Vite still warns that the main chunk is above its 500 kB advice limit.
- `pnpm test:e2e` (after the review fixes) → `11 passed`, including the two new tests (a Sprint 3 area without WCAG 2.1 A/AA violations on desktop and at 390 px without horizontal overflow).
- `openspec validate complete-portal-shell --strict` → valid.
- Manual verification on 2026-12-04, with `pnpm dev` against the local `pta-api` in Docker (rebuilt image) and the seed users: wrong password shows "E-mail ou senha incorretos."; a signed-out visit to `/pedidos` goes to `/entrar?voltar=%2Fpedidos` and the seller returns to Meus pedidos after sign-in; `/usuarios` as a seller shows "Você não tem acesso a esta página" with "Ir para o início" back to Clientes; Clientes em risco shows "Chega na Sprint 3" with the seller's sentence; after **Sair** the manager lands on the Painel do comercial, a Sprint 3 area without the outdated-data warning; deleting the local sessions (simulated expiry) on `/contratos` sends the manager to `/entrar?voltar=…` and back after sign-in; `/entrar?voltar=https://example.com` stays in the portal; a Sprint 3 area at 390 px has no horizontal scroll; the administrator's Sincronização keeps its real screen, with "Nenhuma sincronização hoje." because the local API has no `ERP_API_KEY` and the sync is disabled.

## Related artifacts

- Proposal: [`openspec/changes/archive/2026-12-05-complete-portal-shell/proposal.md`](../../openspec/changes/archive/2026-12-05-complete-portal-shell/proposal.md)
- Specifications: [`openspec/specs/auth/spec.md`](../../openspec/specs/auth/spec.md), [`openspec/specs/portal-navigation/spec.md`](../../openspec/specs/portal-navigation/spec.md), and [`openspec/specs/erp-sync/spec.md`](../../openspec/specs/erp-sync/spec.md)
- Design: [`openspec/changes/archive/2026-12-05-complete-portal-shell/design.md`](../../openspec/changes/archive/2026-12-05-complete-portal-shell/design.md)
- Tasks: [`openspec/changes/archive/2026-12-05-complete-portal-shell/tasks.md`](../../openspec/changes/archive/2026-12-05-complete-portal-shell/tasks.md)

## Usage

A future screen with a sub-path, such as the customer profile of S2-07 (`/clientes/C0003`), is already accepted as a return address; nothing else is needed.

## Implementation notes

- Without a timer, an expired session is noticed on the next request (screen opened or tab focus, the S2-03 refresh rule).
- A `429` from the sign-in rate limit still shows the generic connection message; a specific message is a possible improvement.
