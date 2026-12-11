---
change_id: add-two-factor-sign-in-screens
date: 2026-12-09
status: in-progress
owners: [Tiago Dias Lins]
tags: [web, auth, security, two-factor, accessibility]
related_adrs: []
openspec_change: openspec/changes/add-two-factor-sign-in-screens/
---

# Two-factor sign-in screens on the portal (S3-02, web)

## Objective

Ask for the authenticator code after the password on **Entrar**, so nobody enters the portal with the password alone, and enroll the authenticator on the first access. This is the web side of `pta-api` `add-two-factor-login` (ADR-0008), whose login answers a sign-in challenge instead of a session.

## Change made

- `features/auth/api`: `loginWithCredentials` now reads `{ challenge, expiresAt, next }`; new `setupTwoFactor`, `confirmTwoFactor`, and `verifyTwoFactor`, each with a strict Zod schema (`otpauth://totp/` address, base32 key, exactly 10 recovery codes). `twoFactorFailure` maps an error to `invalid-code`, `challenge-ended`, `wrong-step`, or `unavailable` by the problem `type`, never by its text.
- `features/auth/components`: `AuthScreenLayout` (the hero and the `h1`, split out of `LoginForm` unchanged), `AuthStepCard` (eyebrow, `h2` that takes the focus, description), `TwoFactorCodeForm` (**Digite o código**), `TwoFactorEnrollment` (**Cadastre o app autenticador**), and `RecoveryCodesNotice` (**Guarde seus códigos de recuperação**). `useCodeField` holds the code field shared by the two code screens.
- `LoginPage` keeps the step in state on `/entrar`: `password`, `verify`, `enroll`, or `recovery-codes`. The user enters the `["auth", "me"]` query only after `/2fa/verify`, or on **Continuar** after the enrollment, and then the page navigates with the existing destination rules.
- The key is asked by a mutation started from the password's answer, an event and never an effect (design decision 6). The login, setup, verify, and confirm mutations use `gcTime: 0`.
- New dependency: `qrcode.react` 4.2.0 (ISC), rendering the QR code as an inline SVG.

## Resulting behavior

- A correct password no longer opens the portal: **Entrar** moves to **Digite o código** (`next: "verify"`) or **Cadastre o app autenticador** (`next: "enroll"`), still on `/entrar`.
- **Digite o código**: 6 digits only, checked inline; **Usar um código de recuperação** switches to a recovery code, checked before sending (10 letters `A`–`Z` or digits `2`–`7`, ignoring case, spaces, and hyphens) and sent as `XXXXX-XXXXX`; another format shows "Digite o código como aparece na lista, por exemplo ABCDE-FGH23." without a request. A wrong code shows "Código inválido.", clears the field, and lets the user try again; an ended challenge or a changed account returns to **Entrar** with its alert; an unavailable API keeps the step with "Não foi possível verificar agora. Tente novamente.".
- **Cadastre o app autenticador**: three steps naming Google Authenticator and Microsoft Authenticator, the QR code with an accessible name, the key in blocks of 4, and **Ativar e entrar**. A wrong code keeps the QR code and the key. If the key cannot be prepared, **Tentar de novo** asks again; if the challenge ended first, **Entrar** returns with its alert.
- **Guarde seus códigos de recuperação**: the 10 codes, **Copiar códigos** (one per line, with a message when copying fails), and **Continuar** enabled only after "Guardei os códigos em um lugar seguro". **Continuar** opens the role home or the requested screen. A list with other than 10 codes is refused.
- **Voltar para o e-mail e a senha** on both code screens returns to an empty **Entrar** form.
- A confirmation answer without exactly 10 recovery codes is not shown as the codes: the enrollment stays with the unavailable alert.
- Nothing about the sign-in is kept in the URL or in web storage; the caches drop the challenge, the key, and the recovery codes when `/entrar` closes.

## Impact

- **Breaking with the previous `pta-api`:** this version cannot sign in against a `pta-api` that still answers `{ user }` at login, and the new `pta-api` cannot be used by the previous web. Both, and pta-mobile S3-11, reach `main` together; the API pull request links this one.
- No other screen changes. The API client (`src/app/api-client.ts`) is unchanged: a `401` from `/2fa/*` also clears the cached user and the other cached data, which is harmless because nobody is signed in during these steps, and the steps read the answer themselves.
- Bundle: `vite build` → `index-*.js` `581.36 kB` (`176.30 kB` gzip) with `qrcode.react`; the chunk-size warning was already there before this change.

## Validations executed

Run on `feat/s3-02-two-factor-web` on 2026-12-09:

- OpenSpec: `pnpm spec:validate` → `Totals: 13 passed, 0 failed (13 items)`, including `change/add-two-factor-sign-in-screens`. Final gates after the review fixes, below.
- Cycle 1 (API reading). Red `14c57fd`: `two-factor-api.test.ts` failing (the new functions and schemas did not exist). Green `dc088cd`: `Tests 11 passed (11)`.
- Cycle 2 (code step). Red `b763a00`: `two-factor-sign-in.test.tsx` failing and the sign-in tests of `router.test.tsx` and `session-return.test.tsx` updated to type the code. Green `890b2a6`: `Tests 11 passed (11)` in `two-factor-sign-in.test.tsx`, full suite passing.
- Cycle 3 (enrollment and recovery codes). Red `ec909f8`: `two-factor-enrollment.test.tsx` → `Tests 10 failed (10)` (the `enroll` answer still led to **Digite o código**). Green `02e1dcb`: `Tests 10 passed (10)`; `pnpm exec vitest run src/app/` → `Tests 239 passed (239)`.
- Playwright `f8a0f77`: `e2e/two-factor.spec.ts` → `6 passed` (the three screens at desktop and `390 px`, no horizontal overflow, no WCAG 2.1 A/AA violation). The first run failed on the recovery-codes screen because the test's fake user lacked `vendedorErp`; the strict schema refused it and the screen showed the unavailable alert, as it should.
- Refactor `1f2b664` (`useCodeField`): `Tests 21 passed (21)` on both two-factor files.
- Reverse proofs (18, one at a time, on `two-factor-sign-in`, `two-factor-enrollment`, `router`, and `session-return`): the enrollment answer led to the code step; verify not starting the session; **Continuar** enabled before the checkbox; codes copied on one line; copy failure not reported; **Continuar** not starting the session; the codes kept in web storage; the key not grouped; the QR code without an accessible name; any text accepted as a code; a refused code not cleared; the key asked again silently; **Tentar de novo** doing nothing; an ended challenge kept on the code step; a wrong code taken as unavailable; enrollment **Voltar** doing nothing; an ended challenge before the key kept on the enrollment; fewer than 10 codes accepted. The first run caught 15 of 16: no test refused an incomplete list of codes; `d248fcf` added it. The coverage report showed two enrollment paths without a test; `cac1a45` covered them. After the review fixes: `18/18 caught`. Cycle 7 added two proofs (a recovery code in another format sent; a recovery code sent as typed), both caught.
- Branch review (`citi-review-change`, 2026-12-09): boundaries, validation, query keys, and security without problems. Found: when `/2fa/setup` answered an ended challenge, the enrollment card stayed with a back button instead of returning to **Entrar** as the spec requires (the test of `cac1a45` pinned the deviation); three tests had no scenario (incomplete codes list, failed copy, going back from the enrollment).
- Cycle 6 (review fixes). Spec and design first `1fa3501` (four scenarios, design decision 6: the key asked by an event). Red `7db3506`: `two-factor-enrollment.test.tsx` → `Tests 1 failed | 12 passed (13)` (the enrollment card stayed). Green `ffee42d` (setup mutation from the password's answer, the enrollment's own ended state removed): `pnpm exec vitest run src/app/` → `Tests 242 passed (242)`; reverse proofs `18/18 caught`.
- Cycle 7 (recovery code format, found while reading the API for S3-11: `pta-api` answers `400` to a recovery code in another format, which the screen showed as "Não foi possível verificar agora."). Spec first `54e77b2`. Red `820542b`: `two-factor-sign-in.test.tsx` → `Tests 3 failed | 11 passed (14)`. Green `c29b5d2` (`normalizeRecoveryCode`): `pnpm exec vitest run src/app/` → `Tests 245 passed (245)`.
- Consolidation fix `ca207ce` (`gcTime: 0`, proposal and design decision 6): the proposal said the challenge and the codes were never in the query cache, but the mutations kept them for 5 minutes after the screen closed.
- `pnpm format:check` → `All matched files use Prettier code style!`
- `pnpm verify` → `Test Files 52 passed (52)`, `Tests 541 passed (541)`, OpenSpec `Totals: 13 passed, 0 failed (13 items)`, skills check passing.
- `pnpm build` → exit code 0.
- `pnpm test:coverage` → all files 97.05% statements, 90.45% branches, 97.62% functions, 97.32% lines; `login-page.tsx` 98.33% lines, the new components, `use-code-field.ts`, and `recovery-code.ts` 100% lines.
- `pnpm test:e2e` → `33 passed`.
- Manual verification against a running `pta-api`: not run; the screens are covered against the `add-two-factor-login` contract with MSW and Playwright route mocks.

## Related artifacts

- Proposal: [`openspec/changes/add-two-factor-sign-in-screens/proposal.md`](../../openspec/changes/add-two-factor-sign-in-screens/proposal.md)
- Specification: [`auth`](../../openspec/changes/add-two-factor-sign-in-screens/specs/auth/spec.md) delta
- Design: [`design.md`](../../openspec/changes/add-two-factor-sign-in-screens/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/add-two-factor-sign-in-screens/tasks.md)
- API: `pta-api` `add-two-factor-login` and its ADR-0008, which replaces only the sign-in step of ADR-0001 decision 2.
- ADR: Not applicable. The cross-project decision (a second factor at sign-in, the challenge, the recovery codes) is recorded in `pta-api` ADR-0008; the web choices (steps in memory on one route, `qrcode.react`, the key as a short-lived query) are local and reversible, recorded in design decisions 1, 5, and 6.

## Usage

- Sign in at `/entrar`. On the first access, read the QR code with an authenticator app, type its code, keep the 10 recovery codes, check the box, and **Continuar**. On later sign-ins, type the app's code, or a recovery code through **Usar um código de recuperação**.
- In the test environment, a lost authenticator is cleared in `pta-api` with `pnpm auth:reset-2fa <email>` (`TWO_FACTOR_RESET_ENABLED=true`); the Users screen that does it is S3-15.

## Implementation notes

- A reload or a new tab during the second factor starts again at the password: the challenge lives only in memory (design decision 1).
- Closing or reloading **Guarde seus códigos de recuperação** loses the codes: the confirmation already opened the session, so the next visit enters the portal directly. The way out is clearing the user's second factor (`pnpm auth:reset-2fa` in `pta-api`, later the Users screen of S3-15).
- `navigator.clipboard` needs a secure context; outside it, **Copiar códigos** shows its failure message and the codes stay on the screen.
- The recovery codes cannot be seen again, and the user cannot change their own authenticator from the portal; both are out of scope.
- The MSW warnings about unhandled `/api/v1/orders` requests in the test output come from earlier tests and do not affect them.
