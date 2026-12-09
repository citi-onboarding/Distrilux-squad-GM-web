## 1. SDD

- [x] 1.1 Write the proposal, the `auth` spec delta, and the design
- [x] 1.2 Run `openspec validate add-two-factor-sign-in-screens --strict`

## 2. Cycle 1: API reading

- [x] 2.1 Red: developer writes API tests for the login challenge, `setupTwoFactor`, `confirmTwoFactor`, `verifyTwoFactor` (code and recovery code), contract errors, and the mapping of `401`/`409`/other failures
- [x] 2.2 Green: schemas, API functions, and the failure mapping
- [x] 2.3 Refactor and rerun

## 3. Cycle 2: code step

- [x] 3.1 Red: developer writes screen tests for the code step (password leads to the code, correct code, wrong code, ended challenge, digits only, recovery code, going back, nothing in web storage, role homes and requested screen after the code), and updates the existing sign-in tests to answer the code
- [x] 3.2 Green: shared layout, code form, `LoginPage` steps, and the API client skipping `/2fa/*`
- [ ] 3.3 Refactor and rerun

## 4. Cycle 3: enrollment and recovery codes

- [ ] 4.1 Red: developer writes screen tests for the enrollment (QR code and grouped key, confirm, wrong code, setup failure) and the recovery codes (listed, copy, **Continuar** disabled until checked, opens the home)
- [ ] 4.2 Green: `qrcode.react`, enrollment, and recovery codes screens
- [ ] 4.3 Red and Green: Playwright with axe for the three screens at desktop and `390 px`
- [ ] 4.4 Refactor and rerun

## 5. Consolidation

- [ ] 5.1 Reverse proofs: break each rule on purpose and confirm a test fails
- [ ] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm build`, `pnpm test:coverage`, and `pnpm test:e2e`
- [ ] 5.3 Write `docs/changes/add-two-factor-sign-in-screens.md`, decide on an ADR, and update the index
- [ ] 5.4 Review the branch and prepare the pull request text
