# auth Specification

## Purpose

Provide web portal authentication (**Entrar**), server-backed cookie session hydration, role-based landing redirects, client-side route permission enforcement with access-denied feedback, and session termination (**Sair**) for all four DistriLux user roles.

## Requirements

### Requirement: Prototype-aligned Entrar screen with credential validation

The web application SHALL render the **Entrar** screen at `/entrar` following the DistriLux dark navy and electric gold prototype layout, with visible associated labels for `E-mail` and `Senha`, a keyboard-accessible control to show or hide the password, a primary `Entrar` submit action with loading feedback, client-side validation for missing or malformed credentials, and an accessible alert banner displaying exactly `"E-mail ou senha incorretos."` whenever authentication is rejected with HTTP `401`, whatever text the server sends and without saying which of the two fields is wrong.

#### Scenario: Unauthenticated visitor opens the Entrar screen

- **WHEN** an unauthenticated visitor navigates to `/entrar`
- **THEN** the page displays the DistriLux hero and frosted login card with labelled `E-mail` and `Senha` inputs, a password visibility toggle, and an `Entrar` submit button, without exposing quick-login developer shortcuts

#### Scenario: User toggles password visibility

- **WHEN** a visitor types a password in the `Senha` field and activates the show/hide password control
- **THEN** the input toggles between masked (`password`) and visible (`text`) modes while keeping accessible state labels updated

#### Scenario: User submits invalid credentials

- **WHEN** a visitor submits email and password on `/entrar` and the API responds with HTTP `401`
- **THEN** the user remains on `/entrar` and sees an accessible error alert (`role="alert"`) displaying exactly `"E-mail ou senha incorretos."`

#### Scenario: Server sends a different rejection text

- **WHEN** the API rejects the sign-in with HTTP `401` and a message other than `"E-mail ou senha incorretos."`
- **THEN** the alert still displays exactly `"E-mail ou senha incorretos."` and never the server's text

#### Scenario: User submits empty required fields

- **WHEN** a visitor submits the **Entrar** form with an empty `E-mail` or `Senha` field
- **THEN** the form displays accessible inline validation errors in Brazilian Portuguese linked to the invalid fields and does not send a login request

### Requirement: Session termination via Sair action

The web application SHALL provide a visible, accessible **Sair** action in the authenticated portal shell that calls `POST /api/v1/auth/logout` with credentials included, clears the client's cached authentication state, and redirects the user to `/entrar` without remembering the screen they were on, so protected routes are no longer accessible and the next sign-in lands on the role home.

#### Scenario: Authenticated user clicks Sair

- **WHEN** an authenticated user activates the **Sair** button in the portal shell
- **THEN** the application sends `POST /api/v1/auth/logout` with credentials included, clears the authenticated user from client state, redirects to `/entrar`, and redirects any subsequent visit to a protected route back to `/entrar`

#### Scenario: Signing out does not remember the screen

- **WHEN** an authenticated `VENDEDOR` on `/pedidos` activates **Sair** and then signs in again
- **THEN** `/entrar` carries no requested screen and the sign-in lands on `/clientes`

### Requirement: Accessibility of authentication and access-denied screens

The **Entrar** screen, provisional role home pages, and access-denied screen SHALL satisfy WCAG 2.1 A and AA standards with Brazilian Portuguese (`pt-BR`) copy, one `h1` per screen, visible focus indicators, associated form labels and error descriptions, and zero automatically detectable axe violations.

#### Scenario: Automated accessibility audit on Entrar screen

- **WHEN** an automated WCAG 2.1 A and AA audit scans `/entrar`
- **THEN** the page reports zero accessibility violations

### Requirement: Role home landing and return to the requested screen after sign-in

The web application SHALL hydrate the active session from `GET /api/v1/auth/me` using browser credentials (`credentials: "include"`), authenticate via `POST /api/v1/auth/login`, and route each authenticated user to the first area of their role menu (`VENDEDOR` to `/clientes`, `GERENTE` to `/painel`, `FINANCEIRO` to `/fila`, `ADMINISTRADOR` to `/usuarios`), redirecting `/` and `/entrar` accordingly. When the sign-in carries a requested portal screen that the user's role may open, the application SHALL open that screen instead of the role home; a requested screen outside the role's permissions, or any address that is not a portal screen, SHALL be ignored in favor of the role home.

#### Scenario: Salesperson logs in and lands on /clientes

- **WHEN** a `VENDEDOR` submits valid credentials on `/entrar` without a requested screen
- **THEN** the browser sends `POST /api/v1/auth/login` with credentials included, stores no session token in web storage, and redirects to `/clientes` inside the portal shell with the user's name and role

#### Scenario: Commercial manager logs in and lands on /painel

- **WHEN** a `GERENTE` submits valid credentials on `/entrar` without a requested screen
- **THEN** the application redirects to `/painel` inside the portal shell

#### Scenario: Finance analyst logs in and lands on /fila

- **WHEN** a `FINANCEIRO` submits valid credentials on `/entrar` without a requested screen
- **THEN** the application redirects to `/fila` inside the portal shell

#### Scenario: Administrator logs in and lands on /usuarios

- **WHEN** an `ADMINISTRADOR` submits valid credentials on `/entrar` without a requested screen
- **THEN** the application redirects to `/usuarios` inside the portal shell

#### Scenario: Sign-in returns to the requested screen

- **WHEN** a `VENDEDOR` signs in on `/entrar` that carries the requested screen `/pedidos`
- **THEN** the application opens `/pedidos` instead of `/clientes`

#### Scenario: Requested screen of another role leads to the role home

- **WHEN** a `VENDEDOR` signs in on `/entrar` that carries the requested screen `/usuarios`
- **THEN** the application opens `/clientes` and does not show the access-denied page

#### Scenario: Address outside the portal is ignored

- **WHEN** a user signs in on `/entrar` that carries `https://example.com`, `//example.com`, or an unknown path such as `/rota-inexistente` as the requested screen
- **THEN** the application opens the user's role home and never leaves the portal

#### Scenario: Root route redirects according to session state

- **WHEN** an unauthenticated visitor opens `/`
- **THEN** the application redirects to `/entrar`
- **WHEN** an already-authenticated user opens `/` or `/entrar`
- **THEN** the application redirects directly to their role's home route without requiring them to sign in again

#### Scenario: Signed-in user opens a sign-in link with a requested screen

- **WHEN** an already-authenticated `GERENTE` opens `/entrar` that carries the requested screen `/contratos`
- **THEN** the application opens `/contratos` without asking them to sign in again

### Requirement: Role-based route protection with the requested screen kept

The web application SHALL protect every portal area according to the role matrix of the `portal-navigation` capability, sending unauthenticated visitors to `/entrar` while keeping the screen they requested, rendering the exact message `"Você não tem acesso a esta página"` with an `"Ir para o início"` action that opens the user's own home route when an authenticated user visits a route outside their permissions, showing in the menu only the areas of the authenticated role, and keeping `/prototype/customer-profile` and `/prototype/design-system` accessible without login.

#### Scenario: Unauthenticated visitor navigates directly to a protected route

- **WHEN** an unauthenticated visitor navigates to `/pedidos`
- **THEN** the application opens `/entrar` carrying `/pedidos` as the requested screen and does not render protected content

#### Scenario: Authenticated user navigates to a route outside their role permissions

- **WHEN** an authenticated `VENDEDOR` navigates to `/usuarios`
- **THEN** the page displays `"Você não tem acesso a esta página"` with an `"Ir para o início"` action that opens `/clientes`

#### Scenario: Authorized secondary role accesses a shared portal area

- **WHEN** an authenticated `GERENTE` navigates to `/clientes` or an authenticated `FINANCEIRO` navigates to `/pedidos`
- **THEN** the application renders the requested page inside the portal shell

#### Scenario: Design system prototype routes remain publicly reachable

- **WHEN** an unauthenticated visitor navigates to `/prototype/customer-profile` or `/prototype/design-system`
- **THEN** the application renders the prototype page without redirecting to `/entrar`

### Requirement: Expired session returns to sign-in without losing the requested screen

When the API rejects a request of a signed-in user with HTTP `401` because the session expired, the web application SHALL clear the signed-in user and open `/entrar` carrying the screen the user was on, so that signing in again returns to that screen. The application MUST NOT keep the session alive with timed requests.

#### Scenario: Session expires while the user is on a screen

- **WHEN** a signed-in `VENDEDOR` is on `/pedidos` and a request of that screen is rejected with HTTP `401`
- **THEN** the application opens `/entrar` carrying `/pedidos` as the requested screen, and signing in again opens `/pedidos`

#### Scenario: Reopening the portal after the session expired

- **WHEN** a user whose session expired reopens `/pedidos` and `GET /api/v1/auth/me` answers HTTP `401`
- **THEN** the application opens `/entrar` carrying `/pedidos` as the requested screen

### Requirement: Screen data of the previous session is forgotten

When the user signs out with **Sair**, when the session expires, and when someone signs in, the web application SHALL forget every screen data it kept from the previous session, keeping only the signed-in user, so that a person who signs in on the same browser never sees data loaded for someone else (RN-08). The session MUST live only in the HTTP-only cookie, never in web storage.

#### Scenario: Data forgotten on Sair

- **WHEN** a signed-in seller with screen data loaded activates **Sair**
- **THEN** that screen data is no longer kept by the application

#### Scenario: Data forgotten when the session expires

- **WHEN** a request of a signed-in seller with screen data loaded is rejected with HTTP `401`
- **THEN** that screen data is no longer kept by the application and `/entrar` opens

#### Scenario: Data forgotten when someone signs in

- **WHEN** screen data is still kept on `/entrar` and a manager signs in
- **THEN** that screen data is no longer kept by the application and the manager's home opens

### Requirement: First-access mandatory password change step on Entrar

When `POST /api/v1/auth/login` returns `next: "change-password"`, the **Entrar** flow SHALL keep the challenge strictly in memory and display a password-change card prompting for `Nova senha` (at least 8 characters) and `Confirmar nova senha`. Submitting valid matching passwords SHALL send `POST /api/v1/auth/password/change` with `{ challenge, newPassword }` and transition straight into the returned `enroll` (loading QR code setup) or `verify` two-factor step. If the API rejects with `password-unchanged` (`409`), the card SHALL remain visible with an inline alert instructing the user to choose a password different from the initial one. If the challenge has expired (`401`), the screen SHALL return to the password form with the session-expired notice.

#### Scenario: Newly created user replaces their initial password and proceeds to 2FA setup

- **WHEN** a user signs in on `/entrar`, `POST /api/v1/auth/login` responds with `next: "change-password"`, and the user submits two matching 8+ character passwords
- **THEN** the application calls `POST /api/v1/auth/password/change`, transitions immediately to the two-factor enrollment step when the API responds with `next: "enroll"`, and stores neither the passwords nor the challenge in web storage

#### Scenario: Mismatched or short passwords are blocked client-side

- **WHEN** the user submits `Nova senha` shorter than 8 characters or different from `Confirmar nova senha`
- **THEN** the form shows accessible inline validation errors in Brazilian Portuguese and does not call `POST /api/v1/auth/password/change`

#### Scenario: Reusing the initial password keeps the user on the password-change step

- **WHEN** `POST /api/v1/auth/password/change` responds with HTTP `409` and problem type `password-unchanged`
- **THEN** the card displays `"A nova senha deve ser diferente da senha inicial."` in an alert banner without discarding the screen
