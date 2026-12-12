## MODIFIED Requirements

### Requirement: Prototype-aligned Entrar screen with credential validation

The web application SHALL render the **Entrar** screen at `/entrar` following the DistriLux dark navy and electric gold prototype layout, with visible associated labels for `E-mail` and `Senha`, a keyboard-accessible control to show or hide the password, a primary `Entrar` submit action with loading feedback, client-side validation for missing or malformed credentials, and an accessible alert banner displaying exactly `"E-mail ou senha incorretos."` whenever authentication is rejected with HTTP `401`, whatever text the server sends and without saying which of the two fields is wrong.

#### Scenario: Unauthenticated visitor opens the Entrar screen

- **WHEN** an unauthenticated visitor navigates to `/entrar`
- **THEN** the page displays the power grid scene with the login card in the center, showing the DistriLux mark and the word "DistriLux" above the `Entrar` heading, labelled `E-mail` and `Senha` inputs, a password visibility toggle, and an `Entrar` submit button, without exposing quick-login developer shortcuts

#### Scenario: Page heading kept for screen readers only

- **WHEN** an unauthenticated visitor opens `/entrar`
- **THEN** the page's level-1 heading "Portal DistriLux: pedidos, crédito e carteira no mesmo lugar." is exposed to assistive technologies but not shown, and the marketing texts and "Distribuidora de materiais elétricos" are not shown

#### Scenario: Step cards without an eyebrow

- **WHEN** any sign-in step is shown (password, first-access password, authenticator enrollment, code, or recovery codes)
- **THEN** its card shows the mark, "DistriLux", and the step heading, without the texts "Acesso ao portal", "Primeiro acesso", or "Verificação em duas etapas" above the heading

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
