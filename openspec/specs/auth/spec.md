# auth Specification

## Purpose

Provide web portal authentication (**Entrar**), server-backed cookie session hydration, role-based landing redirects, client-side route permission enforcement with access-denied feedback, and session termination (**Sair**) for all four DistriLux user roles.

## Requirements

### Requirement: Prototype-aligned Entrar screen with credential validation

The web application SHALL render the **Entrar** screen at `/entrar` following the DistriLux dark navy and electric gold prototype layout, with visible associated labels for `E-mail` and `Senha`, a keyboard-accessible control to show or hide the password, a primary `Entrar` submit action with loading feedback, client-side validation for missing or malformed credentials, and an accessible alert banner displaying `"E-mail ou senha incorretos"` when authentication is rejected with HTTP `401`.

#### Scenario: Unauthenticated visitor opens the Entrar screen

- **WHEN** an unauthenticated visitor navigates to `/entrar`
- **THEN** the page displays the DistriLux hero and frosted login card with labelled `E-mail` and `Senha` inputs, a password visibility toggle, and an `Entrar` submit button, without exposing quick-login developer shortcuts

#### Scenario: User toggles password visibility

- **WHEN** a visitor types a password in the `Senha` field and activates the show/hide password control
- **THEN** the input toggles between masked (`password`) and visible (`text`) modes while keeping accessible state labels updated

#### Scenario: User submits invalid credentials

- **WHEN** a visitor submits email and password on `/entrar` and the API responds with HTTP `401` and message `"E-mail ou senha incorretos"`
- **THEN** the user remains on `/entrar` and sees an accessible error alert (`role="alert"`) displaying `"E-mail ou senha incorretos"`

#### Scenario: User submits empty required fields

- **WHEN** a visitor submits the **Entrar** form with an empty `E-mail` or `Senha` field
- **THEN** the form displays accessible inline validation errors in Brazilian Portuguese linked to the invalid fields and does not send a login request

### Requirement: Per-role home landing after login and session hydration

The web application SHALL hydrate the active session from `GET /api/v1/auth/me` using browser credentials (`credentials: "include"`), authenticate via `POST /api/v1/auth/login`, and route each authenticated user to the provisional home page corresponding to their server-returned role (`VENDEDOR` to `/clientes`, `GERENTE` to `/painel`, `FINANCEIRO` to `/financeiro`, `ADMINISTRADOR` to `/admin`), redirecting `/` and `/entrar` accordingly.

#### Scenario: Salesperson logs in and lands on /clientes

- **WHEN** a `VENDEDOR` submits valid credentials on `/entrar`
- **THEN** the browser sends `POST /api/v1/auth/login` with credentials included, stores no session token in web storage, and redirects to `/clientes` displaying the provisional salesperson home screen inside the portal shell with the user's name and role

#### Scenario: Commercial manager logs in and lands on /painel

- **WHEN** a `GERENTE` submits valid credentials on `/entrar`
- **THEN** the application redirects to `/painel` displaying the provisional manager home screen inside the portal shell

#### Scenario: Finance analyst logs in and lands on /financeiro

- **WHEN** a `FINANCEIRO` submits valid credentials on `/entrar`
- **THEN** the application redirects to `/financeiro` displaying the provisional finance home screen inside the portal shell

#### Scenario: Administrator logs in and lands on /admin

- **WHEN** an `ADMINISTRADOR` submits valid credentials on `/entrar`
- **THEN** the application redirects to `/admin` displaying the provisional administrator home screen inside the portal shell

#### Scenario: Root route redirects according to session state

- **WHEN** an unauthenticated visitor opens `/`
- **THEN** the application redirects to `/entrar`
- **WHEN** an already-authenticated user opens `/` or `/entrar`
- **THEN** the application redirects directly to their role's home route without requiring them to sign in again

### Requirement: Role-based route protection and access-denied feedback

The web application SHALL protect `/clientes` (`VENDEDOR`, `GERENTE`, `ADMINISTRADOR`), `/painel` (`GERENTE`, `ADMINISTRADOR`), `/financeiro` (`FINANCEIRO`, `ADMINISTRADOR`), and `/admin` (`ADMINISTRADOR`), redirecting unauthenticated visitors to `/entrar`, rendering the exact message `"Você não tem acesso a esta página"` with a link back to the user's own home route when an authenticated user visits a route outside their permissions, filtering sidebar navigation to routes allowed for the authenticated role, and keeping `/prototype/customer-profile` and `/prototype/design-system` accessible without login.

#### Scenario: Unauthenticated visitor navigates directly to a protected route

- **WHEN** an unauthenticated visitor navigates to `/clientes`, `/painel`, `/financeiro`, or `/admin`
- **THEN** the application redirects to `/entrar` and does not render protected content

#### Scenario: Authenticated user navigates to a route outside their role permissions

- **WHEN** an authenticated `VENDEDOR` navigates to `/painel`, `/financeiro`, or `/admin` (or a `FINANCEIRO` navigates to `/painel`, `/clientes`, or `/admin`, or a `GERENTE` navigates to `/financeiro` or `/admin`)
- **THEN** the page displays `"Você não tem acesso a esta página"` alongside an action to return to their own role home route

#### Scenario: Authorized secondary role accesses a shared portal area

- **WHEN** an authenticated `GERENTE` navigates to `/clientes` or an `ADMINISTRADOR` navigates to `/clientes`, `/painel`, `/financeiro`, or `/admin`
- **THEN** the application renders the requested page inside the portal shell

#### Scenario: Design system prototype routes remain publicly reachable

- **WHEN** an unauthenticated visitor navigates to `/prototype/customer-profile` or `/prototype/design-system`
- **THEN** the application renders the prototype page without redirecting to `/entrar`

### Requirement: Session termination via Sair action

The web application SHALL provide a visible, accessible **Sair** action in the authenticated portal shell that calls `POST /api/v1/auth/logout` with credentials included, clears the client's cached authentication state, and redirects the user to `/entrar` so protected routes are no longer accessible.

#### Scenario: Authenticated user clicks Sair

- **WHEN** an authenticated user activates the **Sair** button in the portal shell
- **THEN** the application sends `POST /api/v1/auth/logout` with credentials included, clears the authenticated user from client state, redirects to `/entrar`, and redirects any subsequent visit to a protected route back to `/entrar`

### Requirement: Accessibility of authentication and access-denied screens

The **Entrar** screen, provisional role home pages, and access-denied screen SHALL satisfy WCAG 2.1 A and AA standards with Brazilian Portuguese (`pt-BR`) copy, one `h1` per screen, visible focus indicators, associated form labels and error descriptions, and zero automatically detectable axe violations.

#### Scenario: Automated accessibility audit on Entrar screen

- **WHEN** an automated WCAG 2.1 A and AA audit scans `/entrar`
- **THEN** the page reports zero accessibility violations
