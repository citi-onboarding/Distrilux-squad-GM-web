## Why

From 05/12 the DistriLux team navigates the whole portal in the test environment (S2-05, F06). Sign-in, the role menus, the role landing, the access-denied page, and the ERP sync indicator already exist (Sprint 1 and S2-03), but four things are missing or differ from the task:

- When the session expires (8 hours without use, `pta-api` ADR-0001) or a link to a protected screen is opened while signed out, the user signs in again and lands on the role home, losing the screen they wanted.
- The Sprint 3 areas look like every other provisional area, so the client cannot tell what each one will do and when it arrives.
- The sign-in error repeats whatever text the server sends; the task fixes it as "E-mail ou senha incorretos.".
- The access-denied action says "Voltar para minha página inicial"; the task asks for "Ir para o início".

The `auth` spec also still lists the Sprint 1 routes (`/financeiro`, `/admin`), which `portal-navigation` replaced; this change corrects them.

## What Changes

- Signed-out visits to a portal screen, and requests rejected because the session expired, go to `/entrar` keeping the requested screen; after signing in, the user returns to it when their role may open it, and otherwise lands on the role home. Only portal screens are accepted as a return address.
- Signing out with **Sair** never remembers a screen.
- Triagem de documentos, Clientes em risco, Painel do comercial, Contratos e avisos, Fila do financeiro, Usuários, and Carga do histórico show "Chega na Sprint 3" with one sentence on what the area will do, from the Sprint 2 plan. Clientes and Pedidos keep "Área provisória", because they arrive in this sprint (S2-07, S2-08, S2-11); Sincronização com o ERP is already real (S2-03).
- The sign-in error is always "E-mail ou senha incorretos." for a rejected sign-in, without saying which field is wrong.
- The access-denied action reads "Ir para o início".
- The data of the previous session is forgotten on **Sair**, when the session expires, and when someone signs in, so a person signing in on the same browser never sees another person's data (review fix, ahead of the customer screens of S2-07).
- Areas that still show "Chega na Sprint 3" show no outdated-data warning, since they show no ERP data yet (review fix).

In scope: the return to the requested screen, the Sprint 3 state, the two texts, the corrected `auth` routes, and their tests.

Out of scope / non-goals:

- The real Clientes, Pedidos, and later screens (S2-07 to S2-11).
- Menu names: they already match the prototype ("Triagem de documentos", "Meus pedidos", "Painel do comercial", "Sincronização com o ERP"); the short names in the task checklist are abbreviations.
- Any change to the API: login, `/me`, logout, the 8-hour expiration, and the server role rules stay as they are.
- A message on the sign-in screen saying that the session expired.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: fixed sign-in error, correct role landing routes, return to the requested screen after sign-in and after an expired session, "Ir para o início", and no remembered screen after **Sair**.
- `auth`: forgetting the previous session's screen data.
- `portal-navigation`: the "Chega na Sprint 3" state of the areas that arrive in Sprint 3, without the outdated-data warning.
- `erp-sync`: no outdated-data warning on an area that still shows "Chega na Sprint 3"; the never-synchronized scenario moves from Clientes em risco to Pedidos.

## Impact

- **Business:** the client sees the whole product in the test week and knows what each future area brings; nobody loses the screen they were on when the session expires.
- **Security:** the return address is limited to the portal's own screens, so the sign-in page cannot send anyone to another site (open redirect). A remembered screen is opened only if the signed-in role may open it, so a different person signing in on the same computer lands on their own home. The server keeps enforcing roles (`API_V1_ROUTE_POLICIES`). No session timer is added, so ADR-0001's 8-hour inactivity expiration keeps working.
- **API contract:** unchanged; uses the existing `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, and `POST /api/v1/auth/logout`.
- **Documentation:** change summary in `docs/changes/complete-portal-shell.md`.
