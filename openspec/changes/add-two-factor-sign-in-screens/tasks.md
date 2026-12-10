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
- [x] 3.3 Refactor and rerun (done together with 4.4: `useCodeField` shared by the code form and the enrollment)

## 4. Cycle 3: enrollment and recovery codes

- [x] 4.1 Red: developer writes screen tests for the enrollment (QR code and grouped key, confirm, wrong code, setup failure) and the recovery codes (listed, copy, **Continuar** disabled until checked, opens the home)
- [x] 4.2 Green: `qrcode.react`, enrollment, and recovery codes screens
- [x] 4.3 Red and Green: Playwright with axe for the three screens at desktop and `390 px`
- [x] 4.4 Refactor and rerun

## 5. Consolidation

- [x] 5.1 Reverse proofs: break each rule on purpose and confirm a test fails
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm build`, `pnpm test:coverage`, and `pnpm test:e2e`
- [x] 5.3 Write `docs/changes/add-two-factor-sign-in-screens.md`, decide on an ADR, and update the index
- [x] 5.4 Review the branch and prepare the pull request text

## 6. Review fixes

- [x] 6.1 Spec and design first: an ended challenge before the key returns to **Entrar**; scenarios for going back from the enrollment, a failed copy, and an incomplete list of codes; design decision 6 (the key asked by an event)
- [x] 6.2 Red: the ended-challenge-before-the-key test expects **Entrar**
- [x] 6.3 Green: setup mutation started from the password's answer; remove the enrollment's own ended-challenge state
- [x] 6.4 Refactor, reverse proofs of the changed paths, and the gates again

## 7. Recovery code format

- [x] 7.1 Spec first: a recovery code is checked before it is sent and sent as `XXXXX-XXXXX` (the API answers `400` to another format, which the screen showed as unavailable)
- [x] 7.2 Red: a recovery code in another format is refused inline; one in lowercase with spaces is sent as shown in the list
- [x] 7.3 Green, refactor, reverse proofs, and the gates again
