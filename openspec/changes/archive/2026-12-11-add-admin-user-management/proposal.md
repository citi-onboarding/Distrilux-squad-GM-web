## Why

Administrators (`ADMINISTRADOR`) currently see a Sprint 3 placeholder card on `/usuarios`, and the sign-in flow has no step for replacing a generated one-time initial password on first access. Implementing the **Usuários** screen and **Cadastrar usuário** modal together with the first-access password change step completes self-service account onboarding, deactivation, and 2FA reset (S3-15).

## What Changes

- Replace the `/usuarios` placeholder route with a real `UsersPage` accessible strictly to `ADMINISTRADOR`, backed by `GET /api/v1/users`, `POST /api/v1/users`, `PATCH /api/v1/users/:id`, and `POST /api/v1/users/:id/2fa/reset`.
- Add the `src/features/users/` feature module with strict Zod response schemas, TanStack Query hooks, `UsersTable`, **Cadastrar usuário** modal (`CreateUserDialog`) including conditional `Vendedor do ERP` input and one-time initial password display with copy button and privacy warning, role-editing modal (`EditRoleDialog`), and explicit confirmation dialogs for deactivating a user (ending open sessions) and resetting 2FA (forcing re-enrollment on next login).
- Extend the Web sign-in flow (`src/features/auth/` and `src/app/routes/login-page.tsx`) to handle `next: "change-password"` returned by `POST /api/v1/auth/login`, rendering an accessible **Trocar senha inicial** step that calls `POST /api/v1/auth/password/change` and proceeds straight into 2FA enrollment or verification while keeping the challenge and passwords strictly in component memory.
- Update `/usuarios` availability metadata in `src/app/portal-sections.ts` and tests previously asserting the `"Chega na Sprint 3"` placeholder on `/usuarios`.
- **Pending operational input (non-blocking):** The final list of DistriLux users and roles requested from Henrique via WhatsApp has not arrived yet; administrators will register accounts directly on `/usuarios` once received.

## In-Scope and Out-of-Scope

- **In scope:** `/usuarios` listing screen, **Cadastrar usuário** modal with one-time generated initial password reveal, editing user role (and ERP seller link), deactivating/reactivating users with deactivation confirmation, resetting 2FA with confirmation, self-deactivation/self-demotion disabled state in UI, first-access forced password change step on `/entrar`, accessible `390 px` responsive layout, unit/integration Vitest specs, and Playwright WCAG 2.1 A/AA spec.
- **Out of scope:** Sending credentials by email or WhatsApp, self-registration, self-service password reset, hard-deleting users, and bulk CSV import of users.

## Capabilities

### New Capabilities

- `users`: Administrator screen at `/usuarios` and modals to list portal accounts, create users with role and conditional ERP seller link showing the generated initial password once, change roles, activate or deactivate accounts terminating active sessions, and reset two-factor authentication.

### Modified Capabilities

- `auth`: Support the `change-password` login challenge step on `/entrar` so accounts provisioned with a one-time initial password must choose a new password before enrolling or verifying their authenticator app.
- `portal-navigation`: Reflect that `/usuarios` now renders the real administrator user management screen instead of the Sprint 3 placeholder card.

## Impact

- **Business:** Allows DistriLux IT administrators to create accounts, remove access immediately, and unlock staff who lost their phone without waiting on developer CLI access.
- **API contract:** Consumes `GET /api/v1/users`, `POST /api/v1/users`, `PATCH /api/v1/users/:id`, `POST /api/v1/users/:id/2fa/reset`, `POST /api/v1/auth/password/change`, and `next: "change-password"` from `POST /api/v1/auth/login` introduced in the companion PR in `Distrilux-squad-GM-api` (API PR must deploy first).
- **Security:** Generated initial passwords, new passwords, and login challenges stay exclusively in React component state (never written to URL parameters or web storage, and `gcTime: 0` on sensitive mutations). Initial password state is cleared immediately when the **Cadastrar usuário** dialog closes.
- **Accessibility & UX:** Reuses the portal's design-system components (`PageHeader`, `DataTable`, `Dialog`, `TextField`, `SelectField`, `Badge`, `Banner`, `Button`, `AuthStepCard`) in Brazilian Portuguese (`pt-BR`) with keyboard-scrollable table overflow at `390 px`.
