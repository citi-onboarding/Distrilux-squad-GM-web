## 1. SDD (Specification)

- [x] 1.1 Create `proposal.md`, `design.md`, delta specs (`users`, `auth`, `portal-navigation`), and `tasks.md` using `openspec instructions`
- [x] 1.2 Validate the OpenSpec change with `pnpm exec openspec validate add-admin-user-management --strict`

## 2. Red (Tests — executed continuously per explicit user request to skip Red/Green pauses)

- [x] 2.1 Write Vitest integration test `src/app/users-screen.test.tsx` covering `/usuarios` listing, role restriction (403-equivalent access denied without API request), self-lockout disabled buttons, **Cadastrar usuário** modal (seller + non-seller, conditional `Vendedor do ERP`, one-time initial password display/copy/clear, duplicate `409` alerts), editing role, deactivating with confirmation, reactivating, and resetting 2FA with confirmation
- [x] 2.2 Add first-access `change-password` challenge tests in `src/app/initial-password-sign-in.test.tsx` (happy path transitioning to `enroll`, client-side validation, `409` `password-unchanged`, expired `401` returning to `/entrar`)
- [x] 2.3 Update tests referencing the retired `/usuarios` Sprint 3 placeholder (`src/app/sprint-3-areas.test.tsx`, `e2e/sprint-3-areas.spec.ts`, and MSW fixtures where `ADMINISTRADOR` lands on `/usuarios`) and add `e2e/users.spec.ts`

## 3. Green (Implementation)

- [x] 3.1 Extend `src/features/auth/` (`types/auth.ts`, `api/auth-schemas.ts`, `api/auth-api.ts`, `api/auth-queries.ts`, `components/initial-password-step.tsx`) and `src/app/routes/login-page.tsx` for the `change-password` step
- [x] 3.2 Implement isolated `src/features/users/` feature (`types/user.ts`, `lib/user-error-message.ts`, `api/users-schemas.ts`, `api/users-api.ts`, `api/users-queries.ts`, `components/erp-seller-input.tsx`, `components/create-user-dialog.tsx`, `components/edit-role-dialog.tsx`, `components/users-table.tsx`)
- [x] 3.3 Implement `src/app/routes/users-page.tsx`, wire `/usuarios` in `src/app/router.tsx`, and remove `/usuarios` from `SPRINT_3_DESCRIPTIONS` in `src/app/portal-sections.ts`

## 4. Refactor

- [x] 4.1 Verify feature boundary isolation, accessible labels/dialogs, mobile `390 px` overflow containment, and clean memory-only credential handling

## 5. Consolidation and Verification

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and attempt `pnpm test:e2e` (`playwright` blocked locally by missing host shared library `libnspr4.so`)
- [x] 5.2 Create `docs/changes/add-admin-user-management.md` from `docs/templates/change.md`, evaluate ADR impact, and update `docs/changes/README.md`
- [x] 5.3 Commit and push `feat/admin-users-management-web` and prepare the pull request description linked to the API PR (await explicit user confirmation before archiving the OpenSpec change)
