---
change_id: show-test-environment-and-date
date: 2026-12-05
status: in-progress
owners: [João Godoy]
tags: [web, environment, top-bar, deploy]
related_adrs: []
openspec_change: openspec/changes/show-test-environment-and-date/
---

# Test environment strip and today's date in the top bar (S2-01, web)

## Objective

Prepare `pta-web` for the published test environment of S2-01: visitors can tell it apart from production at a glance, and the top bar stops showing the fixed prototype date.

## Change made

- `src/shared/lib/env/schema.ts` and `env.ts`: new public build variable `VITE_APP_ENVIRONMENT` (`development`, `test`, or `production`; default `development`), validated with the other `VITE_*` values. The type `AppEnvironment` is exported.
- `src/shared/ui/environment-strip.tsx`: `EnvironmentStrip` draws "Ambiente de teste · os dados são de avaliação e podem ser apagados." with `role="note"` only for `test`, and nothing otherwise.
- `src/app/providers.tsx`: the strip sits above the router, so every page shows it: sign-in, portal screens, prototypes, and not-found.
- `src/shared/lib/datetime.ts`: `formatRecifeDate` writes an instant as the America/Recife date in Portuguese with the first letter capitalized. `RECIFE_TIME_ZONE` is now shared with `features/erp-sync`.
- `src/app/portal-shell.tsx`: the top bar date is `formatRecifeDate(new Date())`, computed on every draw, instead of "Terça-feira, 1 de dezembro de 2026".
- `vite.config.ts`: the tests run in UTC on every machine, like CI.
- `.env.example`, `README.md`, and `docs/boilerplate-guide.md` document the variable.

## Resulting behavior

- **Strip:**
  - Built with `VITE_APP_ENVIRONMENT=test`: the strip is the first element of every page, above the sign-in form and above the portal layout.
  - Built with `development`, `production`, or without the variable: no strip.
  - Any other value: the bundle stops at load with "Invalid environment variables".
- **Date:**
  - The top bar of the signed-in screens shows today's Recife date, for example "Sábado, 5 de dezembro de 2026".
  - At 01:30 UTC on 6 December it still shows Saturday the 5th, the Recife day.
  - A screen opened after midnight in Recife shows the new day; a screen left open keeps the old date until the next navigation or reload.

## Impact

- **API, OpenAPI, and database:** none. No request changes.
- **Security:** none. The variable is public, like every `VITE_*` value, and holds no secret.
- **Configuration:** one optional build variable with a safe default. Local builds and CI keep `development` and show no strip; the Vercel test project sets `test` in the S2-01 deploy pull request.
- **Tests:** every machine now runs Vitest in UTC. All 326 tests pass under it.

## Validations executed

All on branch `feat/s2-01-test-environment-web`, 2026-12-05:

- `pnpm exec openspec validate show-test-environment-and-date --strict` → valid.
- `pnpm format:check` → `All matched files use Prettier code style!`.
- `pnpm verify` → exit code `0`: typecheck, lint, `Test Files 37 passed (37)`, `Tests 326 passed (326)`, OpenSpec `Totals: 8 passed, 0 failed (8 items)`, `skills:check`.
- `pnpm build` → exit code `0`. The "chunks larger than 500 kB" warning already exists on `develop`.
- `pnpm test:coverage` → `Tests 326 passed (326)`; all files 96.04% statements, 91.52% branches; the new files are fully covered.
- `pnpm test:e2e` → `11 passed`.
- TDD evidence:
  - Cycle 1 (strip): Red `Tests 11 failed | 4 passed (15)`; Green `Tests 18 passed (18)` and `pnpm test` `Tests 320 passed (320)`; Refactor `Tests 320 passed (320)`.
  - Cycle 2 (date): Red `Tests 6 failed | 4 passed (10)`; Green `Tests 10 passed (10)` and `pnpm test` `Tests 326 passed (326)`; Refactor `Tests 326 passed (326)`.
- Reverse proofs: twelve deliberate defects, one at a time, with the files checked by SHA-256 after each restore. All made tests fail:
  - default `test` instead of `development` (2 failed);
  - any environment value accepted (4 failed);
  - strip shown in every environment (5 failed);
  - strip never shown (3 failed);
  - strip not placed in the application (2 failed);
  - strip below the pages (2 failed);
  - build value not read (2 failed);
  - date without the capital letter (6 failed);
  - date without the Recife time zone, on a -03:00 machine (4 failed). Before the UTC setting this defect passed locally; the setting was added for it;
  - the same defect with `TZ=UTC` (4 failed);
  - date read once when the module loads (1 failed);
  - fixed date back (3 failed).
- Manual check: a `VITE_APP_ENVIRONMENT=test` build served locally, `/entrar` at 390 px. The strip is the first element of the page, takes two lines, causes no horizontal scroll, and shows light yellow text on dark brown.

## Related artifacts

- Proposal: `openspec/changes/show-test-environment-and-date/proposal.md`
- Specification: `openspec/changes/show-test-environment-and-date/specs/portal-navigation/spec.md`
- Design: `openspec/changes/show-test-environment-and-date/design.md`
- Tasks: `openspec/changes/show-test-environment-and-date/tasks.md`
- New ADR: not applicable. A public build variable and a date label are local and reversible. The hosting choice gets its own ADR in the S2-01 deploy pull request.

## Usage

```sh
# .env on a developer machine (default, no strip)
VITE_APP_ENVIRONMENT=development

# Vercel test project (build variable)
VITE_APP_ENVIRONMENT=test
```

## Implementation notes

- `VITE_*` values are embedded at build time: changing the variable on Vercel needs a new deploy.
- The strip text promises that the test data can be wiped; the team confirms that before the first deploy.
