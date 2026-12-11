## ADDED Requirements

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
