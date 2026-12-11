---
change_id: add-admin-user-management
date: 2026-12-11
status: in-progress
owners: [pta-web]
tags: [users, auth, admin, two-factor, onboarding, s3-15]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/archive/2026-12-11-add-admin-user-management/
---

# Administrator users screen and first-access password change (S3-15, web)

## Objective

Replace the `/usuarios` Sprint 3 placeholder with an administrator-only account management screen and **Cadastrar usuário** modal, and extend `/entrar` so newly provisioned users replace their one-time generated initial password before enrolling two-factor authentication.

## Change made

- Added isolated feature module `src/features/users/` (zero cross-feature imports, concrete kebab-case imports, no barrel files):
  - `types/user.ts`, `lib/user-error-message.ts` (controlled Brazilian Portuguese mapping keyed by HTTP status and RFC 9457 `type` suffixes), `api/users-schemas.ts` (strict Zod 4 schemas), `api/users-api.ts`, and `api/users-queries.ts` (`gcTime: 0` on user creation so `initialPassword` drops from cache immediately).
  - `components/erp-seller-input.tsx` (accessible input linked to a native `<datalist>` populated from synced `erpSellers` while permitting exact manual entry prior to ERP sync).
  - `components/create-user-dialog.tsx` (**Cadastrar usuário** modal transitioning on `201` to a one-time read-only initial password reveal with **Copiar senha**, clipboard status banner, privacy/first-access warning, and full reset on close).
  - `components/edit-role-dialog.tsx` (**Alterar papel** modal enforcing conditional `Vendedor do ERP` and noting link removal when changing away from `Vendedor`).
  - `components/users-table.tsx` (`DataTable` inside a keyboard-focusable horizontal scroll container displaying name, email, Portuguese role label, ERP seller or `"—"`, 2FA badge, active status badge, first-access password indicator, and row actions with the signed-in admin's own role and deactivation buttons disabled).
- Added `src/app/routes/users-page.tsx` composing `PageHeader`, action status `Banner`, loading/empty/retryable error states, `UsersTable`, `CreateUserDialog`, `EditRoleDialog`, and explicit confirmation `Dialog`s for **Desativar usuário** and **Zerar 2FA**.
- Wired `/usuarios` to `UsersPage` in `src/app/router.tsx` (retaining `ADMINISTRADOR`-only `ProtectedRoleRoute`) and removed `/usuarios` from `SPRINT_3_DESCRIPTIONS` in `src/app/portal-sections.ts`.
- Extended `src/features/auth/` (`types/auth.ts`, `api/auth-schemas.ts`, `api/auth-api.ts`, `api/auth-queries.ts`, `components/initial-password-step.tsx`) and `src/app/routes/login-page.tsx` to handle `next: "change-password"` strictly in component memory and submit `POST /api/v1/auth/password/change` before advancing to `enroll` or `verify`.
- Added Vitest tests in `src/app/users-screen.test.tsx` and `src/app/initial-password-sign-in.test.tsx`, added `emptyUsersHandler()` in `src/app/testing/portal-fixtures.ts`, updated `src/app/sprint-3-areas.test.tsx` and `e2e/sprint-3-areas.spec.ts` for the retired placeholder, and added `e2e/users.spec.ts`.

## Resulting behavior

- `ADMINISTRADOR` lands on `/usuarios` and sees registered accounts, 2FA status (`Ativo` / `Pendente`), account status (`Ativo` / `Inativo`), and no `"Chega na Sprint 3"` badge or outdated-ERP-data warning.
- `VENDEDOR`, `GERENTE`, and `FINANCEIRO` navigating to `/usuarios` see `"Você não tem acesso a esta página"` without sending `GET /api/v1/users`.
- Creating a user displays the randomly generated `initialPassword` once in monospace with a **Copiar senha** button; nothing is written to `localStorage`, `sessionStorage`, or the URL, and closing the modal wipes the password from state.
- Editing a user's role updates `papel` (and conditional `vendedorErp`) and refreshes the list. The signed-in administrator's own `Alterar papel` and `Desativar` buttons remain disabled.
- Deactivating a user requires explicit confirmation explaining that open sessions terminate immediately and shows how many sessions were revoked; inactive accounts can be reactivated directly.
- Resetting 2FA requires confirmation explaining that active sessions and recovery codes are invalidated and the user must register the authenticator app again on the next sign-in.
- Signing in with a newly created account returning `next: "change-password"` displays **Crie sua nova senha** (minimum 8 characters, matching confirmation, inline alert on `409 password-unchanged`, return to `/entrar` on expired `401`) and transitions straight into 2FA enrollment or verification.

## Impact

- Depends on the companion PR in `Distrilux-squad-GM-api` (`feat/admin-users-management-api`) implementing `GET/POST /api/v1/users`, `PATCH /api/v1/users/:id`, `POST /api/v1/users/:id/2fa/reset`, `POST /api/v1/auth/password/change`, and `next: "change-password"` on `POST /api/v1/auth/login`. Deploy the API PR before deploying this Web PR.
- No new runtime dependencies; `pnpm-lock.yaml` is unchanged. No new environment variables.
- ADR evaluation: No new ADR required. The screen reuses the existing design system (`ADR-0001`), strict `app -> features -> shared` boundaries, and in-memory login challenge state machine introduced with two-factor authentication.

## Validations executed

- `OPENSPEC_TELEMETRY=0 pnpm exec openspec validate add-admin-user-management --strict` — passed (`Change 'add-admin-user-management' is valid`).
- `pnpm format:check` — passed (`All matched files use Prettier code style!`).
- `CI=true OPENSPEC_TELEMETRY=0 taskset -c 0-3 pnpm verify` — passed (`typecheck`, `lint`, `test`: 71 test files / 786 tests passed, `test:architecture`, `spec:validate`: 20 passed / 0 failed, `skills:check`).
- `pnpm test:coverage --maxWorkers=4` — passed (71 test files / 786 tests; coverage: 95.74% statements, 88.16% branches, 97.55% functions, 96.38% lines).
- `pnpm build` — passed (`tsc --noEmit` and `vite build`, 364 modules transformed).
- `pnpm exec playwright test e2e/users.spec.ts e2e/sprint-3-areas.spec.ts` — blocked locally because the Linux host is missing shared library `libnspr4.so` (`chrome-headless-shell` exited with code `127`). Must be executed in an environment/CI runner with Chromium OS libraries installed.

## Related artifacts

- OpenSpec proposal: `openspec/changes/archive/2026-12-11-add-admin-user-management/proposal.md`
- OpenSpec design: `openspec/changes/archive/2026-12-11-add-admin-user-management/design.md`
- OpenSpec delta specs: `openspec/changes/archive/2026-12-11-add-admin-user-management/specs/users/spec.md`, `openspec/changes/archive/2026-12-11-add-admin-user-management/specs/auth/spec.md`, `openspec/changes/archive/2026-12-11-add-admin-user-management/specs/portal-navigation/spec.md`
- OpenSpec tasks: `openspec/changes/archive/2026-12-11-add-admin-user-management/tasks.md`
- Related ADR: `docs/adr/0001-design-system.md`
- Companion API change: `Distrilux-squad-GM-api` (`feat/admin-users-management-api`, `docs/changes/add-admin-user-management.md`)

## Usage

1. Sign in as an `ADMINISTRADOR` user and open `/usuarios`.
2. Click **Cadastrar usuário**, fill `Nome`, `E-mail`, `Papel` (and `Vendedor do ERP` when selecting `Vendedor`), and submit. Copy and privately deliver the one-time initial password before closing the dialog.
3. Use row actions (`Alterar papel`, `Zerar 2FA`, `Desativar` / `Reativar`) to manage existing users.
4. When a new user signs in at `/entrar` with the initial password, complete **Crie sua nova senha** followed by authenticator app setup.

## Implementation notes

- **Pending operational input:** The final list of real DistriLux users and roles requested from Henrique via WhatsApp has not arrived yet; accounts will be created via `/usuarios` once received.
- Per explicit user instruction for this task, the implementation proceeded end-to-end without pausing between Red, Green, and Refactor checkpoints while still delivering full automated tests covering every specified scenario.
