## 1. SDD

- [x] 1.1 Review the proposal, spec, and design with the task owner
- [x] 1.2 Run `pnpm exec openspec validate deploy-test-environment-web --strict`

## 2. Cycle 1: Routing on Vercel

- [x] 2.1 Red: the developer writes failing tests that read `vercel.json`: the `/api/*` rewrite to the Railway address keeping the path, the fallback to `/index.html` after it, and Git deployments off
- [x] 2.2 Green: add `vercel.json`
- [x] 2.3 Refactor with every test still green

## 3. Cycle 2: Deploy after CI

- [x] 3.1 Red: the developer adds `yaml` and writes failing tests that parse `ci-web.yml`: a `deploy` job that needs the CI job, runs only for a push or a manual start on `develop`, deploys with the pinned CLI to production with the three secrets, never runs two deploys at once, and a workflow that cancels older runs only for pull requests
- [x] 3.2 Green: add the `deploy` job and the concurrency rules to `ci-web.yml`
- [x] 3.3 Refactor with every test still green

## 4. Consolidation

- [x] 4.1 Write the README section "Published test environment (Vercel)" for the manager, and link ADR-0006 of `pta-api` from the ADR index
- [x] 4.2 Reverse proofs: break each rule on purpose, one at a time, and confirm the target test fails
- [x] 4.3 Run `pnpm format:check`, `pnpm verify`, `pnpm build`, `pnpm test:e2e`, and `pnpm test:coverage`
- [x] 4.4 Write `docs/changes/deploy-test-environment-web.md` and update the changes index
- [x] 4.5 Review the branch and prepare the pull request text, with the manager's checklist
