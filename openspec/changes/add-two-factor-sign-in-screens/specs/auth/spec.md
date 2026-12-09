## MODIFIED Requirements

### Requirement: Role home landing and return to the requested screen after sign-in

The web application SHALL hydrate the active session from `GET /api/v1/auth/me` using browser credentials (`credentials: "include"`), authenticate with the password via `POST /api/v1/auth/login` and then with the second factor, and route each authenticated user to the first area of their role menu (`VENDEDOR` to `/clientes`, `GERENTE` to `/painel`, `FINANCEIRO` to `/fila`, `ADMINISTRADOR` to `/usuarios`), redirecting `/` and `/entrar` accordingly. When the sign-in carries a requested portal screen that the user's role may open, the application SHALL open that screen instead of the role home; a requested screen outside the role's permissions, or any address that is not a portal screen, SHALL be ignored in favor of the role home.

#### Scenario: Salesperson logs in and lands on /clientes

- **WHEN** a `VENDEDOR` submits valid credentials and then a correct authenticator code on `/entrar` without a requested screen
- **THEN** the browser sends `POST /api/v1/auth/login` and `POST /api/v1/auth/2fa/verify` with credentials included, stores no session token, challenge, or code in web storage, and redirects to `/clientes` inside the portal shell with the user's name and role

#### Scenario: Commercial manager logs in and lands on /painel

- **WHEN** a `GERENTE` signs in with the password and the authenticator code on `/entrar` without a requested screen
- **THEN** the application redirects to `/painel` inside the portal shell

#### Scenario: Finance analyst logs in and lands on /fila

- **WHEN** a `FINANCEIRO` signs in with the password and the authenticator code on `/entrar` without a requested screen
- **THEN** the application redirects to `/fila` inside the portal shell

#### Scenario: Administrator logs in and lands on /usuarios

- **WHEN** an `ADMINISTRADOR` signs in with the password and the authenticator code on `/entrar` without a requested screen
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

## ADDED Requirements

### Requirement: Authenticator code after the password

After a correct password whose answer asks for the code (`next: "verify"`), the web application SHALL show, still on `/entrar`, the **Digite o código** screen with a labelled 6-digit code field that accepts only digits, a **Confirmar** action, an action **Usar um código de recuperação** that switches the field to a recovery code, and an action to go back to the e-mail and password. It SHALL NOT open the portal before the second factor. A code answered with HTTP `401` and `"Código inválido."` SHALL show exactly `"Código inválido."` in an accessible alert and let the user try again; an ended, expired, or unknown challenge SHALL return to the **Entrar** form with the alert `"Sua verificação expirou. Entre com a senha de novo."`. The challenge SHALL be kept only in the screen's memory. A recovery code SHALL be checked before it is sent: ignoring case, spaces, and hyphens, it SHALL be 10 characters among the letters `A`–`Z` and the digits `2`–`7`, and it SHALL be sent as `XXXXX-XXXXX` in uppercase; any other text SHALL show `"Digite o código como aparece na lista, por exemplo ABCDE-FGH23."` without a request.

#### Scenario: Correct password leads to the code

- **WHEN** an enrolled user submits valid credentials on `/entrar`
- **THEN** the **Digite o código** screen asks for the 6 digits of the authenticator app, the URL stays `/entrar`, and `GET /api/v1/auth/me` is still unauthenticated

#### Scenario: Correct code opens the portal

- **WHEN** the user types the correct 6-digit code and confirms
- **THEN** the browser sends `POST /api/v1/auth/2fa/verify` with the challenge and the code and opens the role home

#### Scenario: Wrong code

- **WHEN** the API answers the code with HTTP `401` and `"Código inválido."`
- **THEN** the screen stays on **Digite o código**, shows the alert `"Código inválido."`, and clears the field for another try

#### Scenario: Challenge ended after too many wrong codes

- **WHEN** the API answers the code with HTTP `401` and `"Sua verificação expirou. Entre com a senha de novo."`
- **THEN** the application shows the **Entrar** form again with that alert

#### Scenario: Verification unavailable

- **WHEN** the API answers the code with a network error or an HTTP `5xx`
- **THEN** the screen stays on **Digite o código** with the alert `"Não foi possível verificar agora. Tente novamente."`

#### Scenario: Account changed between the steps

- **WHEN** the API answers the code with HTTP `409`
- **THEN** the application shows the **Entrar** form again with the alert `"Não foi possível continuar. Entre com a senha de novo."`

#### Scenario: Code field accepts only six digits

- **WHEN** the user types letters or fewer than 6 digits and confirms
- **THEN** the field shows an inline error and no request is sent

#### Scenario: Recovery code instead of the app code

- **WHEN** the user chooses **Usar um código de recuperação**, types one of their recovery codes, and confirms
- **THEN** the browser sends `POST /api/v1/auth/2fa/verify` with the challenge and `recoveryCode` and opens the role home

#### Scenario: Recovery code in another format

- **WHEN** the user types `ABCDE-FGH2` or `ABCDE-FGH01` as a recovery code and confirms
- **THEN** the field shows `"Digite o código como aparece na lista, por exemplo ABCDE-FGH23."` and no request is sent

#### Scenario: Recovery code in lowercase or with spaces

- **WHEN** the user types `abcde fgh23` as a recovery code and confirms
- **THEN** the browser sends `recoveryCode` `ABCDE-FGH23`

#### Scenario: Going back to the password

- **WHEN** the user chooses to go back to the e-mail and password
- **THEN** the **Entrar** form is shown with empty fields and the challenge is dropped

#### Scenario: Nothing stored in the browser

- **WHEN** a user signs in with the password and the code
- **THEN** neither `localStorage` nor `sessionStorage` holds the challenge, the code, or any token

### Requirement: Authenticator enrollment on the first access

After a correct password whose answer asks for enrollment (`next: "enroll"`), the web application SHALL request `POST /api/v1/auth/2fa/setup` and show, still on `/entrar`, the **Cadastre o app autenticador** screen with numbered steps naming Google Authenticator or Microsoft Authenticator, the QR code of the `otpauth://` address with an accessible name, the key grouped in blocks of 4 characters for typing, and a 6-digit code field with **Ativar e entrar**. A wrong code SHALL show `"Código inválido."` and keep the QR code; an ended challenge SHALL return to **Entrar** as in the code step.

#### Scenario: First access shows the QR code and the key

- **WHEN** a user who has never enrolled submits valid credentials
- **THEN** the screen **Cadastre o app autenticador** shows the QR code labelled for screen readers and the key returned by the API grouped as `ABCD EFGH ...`

#### Scenario: Confirming the enrollment

- **WHEN** the user types the correct code and chooses **Ativar e entrar**
- **THEN** the browser sends `POST /api/v1/auth/2fa/confirm` with the challenge and the code and shows the recovery codes

#### Scenario: Wrong enrollment code

- **WHEN** the API answers the confirmation with HTTP `401` and `"Código inválido."`
- **THEN** the screen keeps the QR code and the key and shows the alert `"Código inválido."`

#### Scenario: The key could not be prepared

- **WHEN** `POST /api/v1/auth/2fa/setup` fails with a network error or an HTTP `5xx`
- **THEN** the screen shows `"Não foi possível preparar o cadastro. Tente novamente."` with an action to try again, and no QR code

#### Scenario: Challenge ended before the key

- **WHEN** `POST /api/v1/auth/2fa/setup` answers that the challenge ended
- **THEN** the **Entrar** form is shown with the alert `"Sua verificação expirou. Entre com a senha de novo."` and the key is not asked again

#### Scenario: Going back from the enrollment

- **WHEN** the user chooses to go back to the e-mail and password on **Cadastre o app autenticador**
- **THEN** the **Entrar** form is shown with empty fields and the challenge is dropped

### Requirement: Recovery codes shown once

After the enrollment is confirmed, the web application SHALL show **Guarde seus códigos de recuperação** with the 10 codes returned by the API, a **Copiar códigos** action, and a **Continuar** action enabled only after the user checks `"Guardei os códigos em um lugar seguro"`. **Continuar** SHALL open the role home, or the requested screen under the same rules as after any sign-in. The codes SHALL NOT be stored in web storage or kept after leaving the screen. A confirmation answer without exactly 10 codes SHALL NOT be shown as the codes: the enrollment screen stays with `"Não foi possível verificar agora. Tente novamente."`.

#### Scenario: Codes listed once

- **WHEN** the enrollment is confirmed
- **THEN** the 10 codes are listed and **Continuar** is disabled until the confirmation box is checked

#### Scenario: Copying the codes

- **WHEN** the user chooses **Copiar códigos**
- **THEN** the 10 codes are written to the clipboard, one per line, and the screen says `"Códigos copiados."`

#### Scenario: Copying fails

- **WHEN** the browser refuses to write to the clipboard
- **THEN** the screen says `"Não foi possível copiar. Selecione os códigos e copie."` and keeps the codes listed

#### Scenario: Incomplete list of codes refused

- **WHEN** the confirmation answers fewer than 10 recovery codes
- **THEN** the enrollment screen stays with the alert `"Não foi possível verificar agora. Tente novamente."` and no recovery codes are shown

#### Scenario: Continuing to the portal

- **WHEN** the user checks the box and chooses **Continuar**
- **THEN** the application opens the role home and the recovery codes are no longer shown anywhere

### Requirement: Accessibility of the second-factor screens

The **Digite o código**, **Cadastre o app autenticador**, and **Guarde seus códigos de recuperação** screens SHALL satisfy WCAG 2.1 A and AA with Brazilian Portuguese copy, one `h1` per screen, focus moved to the screen heading when the step changes, associated labels and error descriptions, and zero automatically detectable axe violations at desktop width and at `390 px`.

#### Scenario: Automated accessibility audit on the second-factor screens

- **WHEN** an automated WCAG 2.1 A and AA audit scans each second-factor screen at desktop width and at `390 px`
- **THEN** each screen reports zero accessibility violations
