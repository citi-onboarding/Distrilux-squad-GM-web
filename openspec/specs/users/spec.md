# users Specification

## Purpose

Provide the administrator-only **Usuários** management screen at `/usuarios` and its modals so DistriLux IT can view portal accounts, create users with role and conditional ERP seller link displaying the generated initial password once, adjust roles, deactivate or reactivate accounts (ending active sessions on deactivation), and reset two-factor authentication.

## Requirements

### Requirement: Administrator-only Usuários screen lists portal accounts

The web portal SHALL render the **Usuários** screen at `/usuarios` exclusively for authenticated `ADMINISTRADOR` users, loading data from `GET /api/v1/users` and showing loading, empty, and retryable error states without displaying any outdated-ERP-data warning. Each row SHALL present the user's name, email, role label in Brazilian Portuguese, linked ERP seller (`"—"` when absent), two-factor status (`"Ativo"` or `"Pendente"`), account status (`"Ativo"` or `"Inativo"`), and available row actions (`Alterar papel`, `Desativar` or `Reativar`, and `Zerar 2FA`). Users with roles `VENDEDOR`, `GERENTE`, or `FINANCEIRO` visiting `/usuarios` SHALL see `"Você não tem acesso a esta página"` and SHALL NOT trigger a `GET /api/v1/users` request.

#### Scenario: Administrator views the list of portal users

- **WHEN** an authenticated `ADMINISTRADOR` opens `/usuarios` and `GET /api/v1/users` returns registered accounts
- **THEN** the page renders heading `"Usuários"`, displays no `"Chega na Sprint 3"` placeholder and no outdated-data warning, and lists each user's name, email, Portuguese role label, ERP seller name (or `"—"`), 2FA status badge, and active status badge

#### Scenario: Non-administrator cannot open Usuários

- **WHEN** an authenticated `VENDEDOR`, `GERENTE`, or `FINANCEIRO` navigates to `/usuarios`
- **THEN** the portal displays `"Você não tem acesso a esta página"` and does not request `GET /api/v1/users`

#### Scenario: Administrator's own role and deactivation controls are guarded

- **WHEN** the signed-in `ADMINISTRADOR` views their own row in the user table
- **THEN** the `"Alterar papel"` and `"Desativar"` actions for their own account are disabled

### Requirement: Cadastrar usuário modal creates an account and displays the initial password once

Activating the **"Cadastrar usuário"** button on `/usuarios` SHALL open an accessible modal dialog titled `"Cadastrar usuário"` containing inputs for `Nome`, `E-mail`, `Papel`, and (only when `Papel` is `Vendedor`) `Vendedor do ERP` with suggestions populated from `erpSellers`. Submitting valid input SHALL send `POST /api/v1/users`, refresh the user list, and replace the form inside the modal with the generated `initialPassword` shown once in monospace, a **"Copiar senha"** button with status feedback, and a notice explaining that the password will not be shown again and that the user must change it on first sign-in. The initial password SHALL NOT be saved in web storage or the URL and SHALL be cleared from component state when the dialog closes.

#### Scenario: Administrator creates a salesperson and copies the one-time password

- **WHEN** an authenticated `ADMINISTRADOR` opens `"Cadastrar usuário"`, fills name, email, selects `Vendedor`, fills `Vendedor do ERP`, and submits
- **THEN** the portal posts to `POST /api/v1/users`, displays the returned `initialPassword` once with a privacy notice and `"Copiar senha"` button, stores nothing in `localStorage` or `sessionStorage`, and clears the password after closing the dialog

#### Scenario: Salesperson creation requires Vendedor do ERP

- **WHEN** an authenticated `ADMINISTRADOR` selects `Vendedor` in `"Cadastrar usuário"` and submits with `Vendedor do ERP` empty
- **THEN** the modal displays an accessible inline error linked to the field and does not send `POST /api/v1/users`

#### Scenario: Duplicate email or ERP seller conflict shows controlled inline alert

- **WHEN** `POST /api/v1/users` responds with HTTP `409` for problem type `email-already-in-use` or `erp-seller-already-linked`
- **THEN** the modal remains open and displays a clear Brazilian Portuguese alert (`role="alert"`) identifying the duplicate email or ERP seller link

### Requirement: Administrator updates role, toggles active status, and resets 2FA with confirmation

From each user row on `/usuarios`, an authenticated `ADMINISTRADOR` SHALL be able to edit another user's role (and required `Vendedor do ERP` when switching to `Vendedor`) via a modal dialog sending `PATCH /api/v1/users/:id`, deactivate an active user after confirming in a dialog that open sessions will be ended immediately (sending `{ ativo: false }`), reactivate an inactive user (sending `{ ativo: true }`), and reset a user's two-factor authentication after confirming in a dialog that the user must register the authenticator app again on next login (sending `POST /api/v1/users/:id/2fa/reset`). Successful mutations SHALL invalidate and refresh the user list and present a Portuguese status banner reporting the outcome.

#### Scenario: Administrator deactivates a user after confirmation

- **WHEN** an authenticated `ADMINISTRADOR` clicks `"Desativar"` for another active user and confirms in the dialog
- **THEN** the portal sends `PATCH /api/v1/users/:id` with `{ "ativo": false }`, updates the user table, and shows a status banner confirming deactivation and session termination

#### Scenario: Administrator resets a user's 2FA after confirmation

- **WHEN** an authenticated `ADMINISTRADOR` clicks `"Zerar 2FA"` for a user and confirms in the dialog
- **THEN** the portal sends `POST /api/v1/users/:id/2fa/reset`, refreshes the table showing 2FA as `"Pendente"`, and shows a status banner informing that the user will enroll the authenticator app again on the next sign-in

#### Scenario: Administrator changes a user's role

- **WHEN** an authenticated `ADMINISTRADOR` opens `"Alterar papel"` for a `Gerente comercial`, picks `Vendedor`, fills `Vendedor do ERP`, and confirms
- **THEN** the portal sends `PATCH /api/v1/users/:id` with `{ "papel": "VENDEDOR", "vendedorErp": "<seller>" }` and refreshes the table

### Requirement: Usuários screen fits 390 px viewports and satisfies WCAG 2.1 A/AA

The `/usuarios` screen and its dialogs SHALL remain within a `390 px` wide viewport without page-level horizontal overflow (scrolling the wide data table inside its focusable container) and report zero automated WCAG 2.1 A/AA axe violations.

#### Scenario: Usuários screen renders cleanly on mobile width

- **WHEN** an authenticated `ADMINISTRADOR` opens `/usuarios` on a `390 px` wide viewport
- **THEN** the document has no horizontal overflow (`scrollWidth <= clientWidth`) and zero automated WCAG 2.1 A and AA violations
