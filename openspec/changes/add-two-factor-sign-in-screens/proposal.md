## Why

In the 04/12 meeting, Henrique asked for a second factor at sign-in because the portal holds sensitive data (S3-02). `pta-api` now answers a correct password with a sign-in challenge instead of a session (`add-two-factor-login`, ADR-0008): `POST /api/v1/auth/login` returns `{ challenge, expiresAt, next }`, and the session is opened by `POST /api/v1/auth/2fa/confirm` (first access, after `POST /api/v1/auth/2fa/setup`) or `POST /api/v1/auth/2fa/verify`. The **Entrar** screen still expects `{ user }` from the login, so with that `pta-api` version nobody can sign in to the portal: this change must reach `main` together with it.

## What Changes

- **Entrar** keeps the password step; a correct password leads to the code step instead of the role home.
- **Digite o código** (`next: "verify"`): the 6-digit code of the authenticator app, or, through **Usar um código de recuperação**, one recovery code. A wrong code shows "Código inválido." and lets the user try again; an ended or expired challenge returns to **Entrar** with "Sua verificação expirou. Entre com a senha de novo.".
- **Cadastre o app autenticador** (`next: "enroll"`, first access): the steps, the QR code, the key grouped for typing, and the code that confirms the enrollment.
- **Guarde seus códigos de recuperação**: the 10 codes answered by the confirmation, shown once, with **Copiar códigos** and **Continuar** enabled only after "Guardei os códigos em um lugar seguro" is checked.
- The challenge, the key, and the recovery codes live only in the screen's memory, never in the URL or in web storage; the query and mutation caches drop them as soon as the sign-in screen closes. The session stays the `HttpOnly` cookie.

In scope: the sign-in screens, the `features/auth` API reading, a QR code dependency (`qrcode.react`), and unit, component, and Playwright tests with mocked API answers.

Out of scope / non-goals:

- Any `pta-api` change (done in `add-two-factor-login`).
- The manager app (S3-11) and the Users screen that clears a user's second factor (S3-15).
- Changing or removing one's own authenticator, or seeing the recovery codes again.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: the sign-in asks for the second factor after the password, with the enrollment on the first access and the recovery codes shown once.

## Impact

- **Business:** nobody enters the portal with the password alone; whoever loses the phone enters with a recovery code.
- **Security:** no challenge, code, recovery code, or key is stored in the browser beyond the screen's memory; the key and the recovery codes are not logged or cached.
- **API contract:** reads the new `pta-api` login answer and the three `/api/v1/auth/2fa/*` routes; breaking with the previous `pta-api` (`{ user }` at login), so both versions reach `main` together.
- **Dependencies:** `qrcode.react` 4.2.0 (ISC, no dependencies, renders an SVG).
- **Documentation:** `docs/changes/add-two-factor-sign-in-screens.md` and the index.
