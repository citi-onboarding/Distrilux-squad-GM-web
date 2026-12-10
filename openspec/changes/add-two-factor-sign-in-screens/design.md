## Context

See `proposal.md` for the motivation and `specs/auth/spec.md` for the observable behavior.

Current state on `develop`:

- `/entrar` renders `LoginPage` (`src/app/routes/login-page.tsx`), which calls `useLoginMutation` (`features/auth/api/auth-queries.ts`); `loginWithCredentials` parses `{ user }`, the mutation writes the user into the `["auth", "me"]` query and drops the previous session's data, and the page navigates to `useSignInDestination()(papel)`.
- `LoginForm` (`features/auth/components/login-form.tsx`) owns the whole layout: the hero on the left with the page's `h1`, and the glass card with the `h2` "Entrar".
- The API client treats a `401` from any route other than `/auth/login` and `/auth/me` as an expired session (`src/app/api-client.ts`).
- `pta-api` (`add-two-factor-login`, ADR-0008): `/login` answers `{ challenge, expiresAt, next }`; `/2fa/setup` answers `{ otpauthUri, secret }`; `/2fa/confirm` answers `{ user, recoveryCodes }` and sets the cookie; `/2fa/verify` answers `{ user }` and sets the cookie. Wrong code: `401` "Código inválido." (`.../invalid-two-factor-code`); ended challenge: `401` "Sua verificação expirou. Entre com a senha de novo." (`.../sign-in-challenge-ended`); wrong step: `409`.

## Goals / Non-Goals

**Goals:** the three steps on `/entrar` with the existing look; no secret beyond the screen's memory; the same destination rules after the second factor.

**Non-Goals:** routes per step (`/entrar/codigo`), remembering the device, the manager app.

## Decisions

### 1. The steps live in `LoginPage` state, on the same route

`LoginPage` keeps a step value: `password`, `verify` (with the challenge), `enroll` (with the challenge), or `recovery-codes` (with the user and the codes). Each step renders its own card inside one shared layout.

- A reload or a new tab starts again at the password: the challenge is never in the URL or in web storage, and it expires in 5 minutes anyway.
- **Alternative rejected — a route per step with the challenge in `sessionStorage`:** survives a reload, but stores a credential-like value in the browser for no gain.

### 2. The session enters the query cache only at the end

`verifyTwoFactor` and `confirmTwoFactor` return the user; the step mutation writes it into `["auth", "me"]` and drops the previous session's data, as the login did before. For the enrollment, the user is written only on **Continuar**: writing it at confirmation would make the `/entrar` guard redirect to the home before the recovery codes are read.

### 3. A shared layout, split out of `LoginForm`

`AuthScreenLayout` (`features/auth/components`) keeps the hero and the `h1` "Portal DistriLux: ..." and receives the card. `LoginForm`, `TwoFactorCodeForm`, `TwoFactorEnrollment`, and `RecoveryCodesNotice` render only their card, with their `h2`. The current hero markup moves unchanged, so the existing Entrar tests and the axe audit keep passing.

### 4. Errors read the problem type, not the text

`twoFactorFailure(error)` maps an `ApiError` to `invalid-code` (problem type `.../invalid-two-factor-code`), `challenge-ended` (`.../sign-in-challenge-ended`, or any other `401`), `wrong-step` (`409`), or `unavailable` (anything else). The screen shows its own fixed texts, never the server's, like the password step.

### 5. QR code with `qrcode.react`

`QRCodeSVG` renders the `otpauth://` address as an inline SVG with `role="img"` and an `aria-label`; no canvas, no network, no native build. The key is shown grouped in blocks of 4 for typing.

- **Alternative rejected — a QR image from an online service:** would send the key to a third party.

### 6. The key is asked from the password's answer, by an event, not by an effect

When the login answers `next: "enroll"`, the `onSuccess` of the password step moves to `enroll` and starts the setup mutation (`useTwoFactorSetupMutation`). Its `onError` reuses the code steps' handling: an ended challenge or a changed account returns to **Entrar** with its alert; anything else shows `"Não foi possível preparar o cadastro. Tente novamente."`, and **Tentar de novo** starts the mutation again. Each call makes a new key in `pta-api`, so there is no automatic retry. The login, setup, verify, and confirm mutations use `gcTime: 0`, so the password, the challenge, the key, and the recovery codes leave the mutation cache once `/entrar` unmounts.

- **Alternative rejected — a mutation fired from an effect when the step mounts:** React's development double render would ask two keys, and the QR code could show the first while `pta-api` kept the second.
- **Alternative rejected — a query keyed by the challenge:** asks once, but its error lives in the rendered step, so returning to **Entrar** on an ended challenge would need an effect.

## Risks / Trade-offs

- **Release order:** this change only works with the `pta-api` of `add-two-factor-login`, and that `pta-api` only works with this change; both, plus pta-mobile S3-11, reach `main` together.
- **Clipboard:** `navigator.clipboard` needs a secure context; on failure the screen says `"Não foi possível copiar. Selecione os códigos e copie."`, and the codes stay on the screen.
