## Context

The Web portal is organized strictly as `src/app -> src/features -> src/shared` with ESLint `boundaries/dependencies` disallowing cross-feature imports. `/usuarios` is already protected by `ProtectedRoleRoute` for `["ADMINISTRADOR"]` only and is the last remaining Sprint 3 placeholder. The sign-in page (`src/app/routes/login-page.tsx`) already manages an in-memory state machine (`password` -> `enroll` / `verify` -> `recovery-codes`) for ADR-0008 pre-session challenges.

## Goals / Non-Goals

**Goals:**

- Match the existing DistriLux portal look, feel, Brazilian Portuguese copy, and design-system primitives across `/usuarios` and the first-access password change step.
- Keep `src/features/users/` fully isolated from `src/features/auth/` to respect repository architecture boundaries without refactoring unrelated files.
- Never persist initial passwords, new passwords, or login challenges outside component memory.

**Non-Goals:**

- Introducing background polling on `/usuarios` (list refreshes explicitly via TanStack Query invalidation after mutations).
- Moving existing `auth` role helpers out of `src/features/auth/` when a small local role map inside `src/features/users/` avoids broad diff churn.
- Exposing `/usuarios` to `VENDEDOR`, `GERENTE`, or `FINANCEIRO`.

## Decisions

### 1. Isolated `src/features/users/` feature module

Place `types/user.ts`, `api/users-schemas.ts`, `api/users-api.ts`, `api/users-queries.ts`, and `components/` (`users-table.tsx`, `create-user-dialog.tsx`, `edit-role-dialog.tsx`, `erp-seller-input.tsx`) inside `src/features/users/` with concrete kebab-case imports and no barrel files. `src/app/routes/users-page.tsx` receives `currentUserId` (`user.id`) from `src/app/router.tsx` so the feature disables self-role-edit and self-deactivation actions without importing `src/features/auth/`.

### 2. Two-phase `Cadastrar usuário` modal with one-time password reveal

`CreateUserDialog` starts with fields `Nome`, `E-mail`, `Papel`, and conditional `Vendedor do ERP` (rendered and validated only when `papel === "VENDEDOR"`). `ErpSellerInput` renders a styled text input linked to a native `<datalist>` populated from `erpSellers` so administrators can either select an exact synced seller name or enter a new one before the next ERP sync completes. After `POST /api/v1/users` succeeds with `201`, the modal transitions to a read-only reveal displaying the generated `initialPassword` in monospace, a **Copiar senha** button with clipboard success/fallback status banner, and an explicit notice stating the password appears only once and must be delivered privately because the user will change it and enroll 2FA on first sign-in. Closing the dialog clears the generated password from React state.

### 3. Map API problem types to fixed Brazilian Portuguese UI messages

Follow the repository's error-mapping pattern (e.g., `two-factor-failure.ts`): inspect HTTP status and RFC 9457 `type` suffixes (`email-already-in-use`, `erp-seller-already-linked`, `self-lockout`, `user-not-found`, `password-unchanged`) to render clear, controlled Brazilian Portuguese messages rather than displaying arbitrary backend text or stack traces.

### 4. Extend `LoginPage`'s in-memory state machine with `change-password`

Add `{ name: "change-password"; challenge: string }` to `SignInStep` in `src/app/routes/login-page.tsx` and render `InitialPasswordStep` inside `AuthScreenLayout` using `AuthStepCard`. Validate client-side that `newPassword` has at least 8 characters and matches `Confirmar nova senha`. On `POST /api/v1/auth/password/change` success (`gcTime: 0`), advance immediately to `enroll` (calling `prepareEnrollment(nextChallenge)`) or `verify`.

## Risks / Trade-offs

- **Existing tests navigating `ADMINISTRADOR` to `/usuarios`:** Because `/usuarios` is the administrator's home route, tests that mount `/usuarios` without an MSW handler for `GET /api/v1/users` will trigger that request; add a lightweight reusable `emptyUsersHandler()` helper in `src/app/testing/portal-fixtures.ts` and register it where needed.
- **Clipboard API unavailability:** In restricted browser contexts where `navigator.clipboard.writeText` rejects, show a clear warning banner instructing the administrator to select and copy the password manually (matching `RecoveryCodesNotice`).
