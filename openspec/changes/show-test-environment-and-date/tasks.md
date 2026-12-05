## 1. SDD

- [x] 1.1 Review the proposal, spec, and design with the task owner
- [x] 1.2 Run `pnpm exec openspec validate show-test-environment-and-date --strict`

## 2. Cycle 1: Test environment strip

- [x] 2.1 Red: the developer writes failing tests for `VITE_APP_ENVIRONMENT` (default `development`, accepted values, rejected value) and for the strip (shown for `test` on `/entrar` and on a signed-in screen, absent for `development` and `production`)
- [x] 2.2 Green: add the variable to the environment schema, the strip to `shared/ui`, and place it in `src/app/providers.tsx`
- [x] 2.3 Refactor with every test still green

## 3. Cycle 2: Today's date in the top bar

- [ ] 3.1 Red: the developer writes failing tests with a fake clock for today's date, the Recife date near midnight UTC, and the new day on the next draw after midnight
- [ ] 3.2 Green: add the Recife date formatter to `src/shared/lib/datetime.ts` and use it in `src/app/portal-shell.tsx`
- [ ] 3.3 Refactor with every test still green

## 4. Consolidation

- [ ] 4.1 Document `VITE_APP_ENVIRONMENT` in `.env.example`
- [ ] 4.2 Reverse proofs: break each rule on purpose, one at a time, and confirm the target test fails
- [ ] 4.3 Run `pnpm format:check`, `pnpm verify`, `pnpm build`, `pnpm test:e2e`, and `pnpm test:coverage`
- [ ] 4.4 Write `docs/changes/show-test-environment-and-date.md`, evaluate the ADR (none expected), and update the changes index
- [ ] 4.5 Review the branch and prepare the pull request text
