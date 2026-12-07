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

## 5. Cycle 3: Asset and health rules on Vercel (review of the pull request)

- [x] 5.1 Red: the developer writes failing tests that read `vercel.json`: the fallback skips `/assets/`, assets cached for a year, `/health.json` never cached
- [x] 5.2 Green: update the fallback and add `headers` to `vercel.json`
- [x] 5.3 Refactor with every test still green

## 6. Consolidation after the review

- [x] 6.1 Update the README checklist and the change document
- [x] 6.2 Reverse proofs for the new rules
- [x] 6.3 Run `pnpm format:check`, `pnpm verify`, `pnpm build`, `pnpm test:e2e`, and `pnpm test:coverage`
- [x] 6.4 Update the pull request text and reply to the review

## 7. SDD: deploy from `main` (the manager's Git integration)

- [x] 7.1 Review the revised proposal, spec, and design with the task owner
- [x] 7.2 Run `pnpm exec openspec validate deploy-test-environment-web --strict`

## 8. Cycle 4: Deploy from `main`

- [x] 8.1 Red: the developer writes failing tests that read `vercel.json` and `ci-web.yml`: Git deployments not turned off, no job that deploys to Vercel
- [x] 8.2 Green: remove the `git` block of `vercel.json`, bring `ci-web.yml` back to its version before the deploy job, remove the workflow test and the `yaml` dependency, and `.vercel` in `.gitignore`
- [x] 8.3 Refactor with every test still green

## 9. Consolidation for `main`

- [x] 9.1 Rewrite the README section and the change document; `git grep` finds no leftover of the deploy job or the secrets
- [x] 9.2 Reverse proofs for the new rules
- [x] 9.3 Run `pnpm format:check`, `pnpm verify`, `pnpm build`, `pnpm test:e2e`, and `pnpm test:coverage`
- [x] 9.4 Prepare the pull request text

## 10. Cycle 5: Checks on `main` (review of the `main` pull request)

- [x] 10.1 Red: the developer writes failing tests that read `ci-web.yml`: `push` and `pull_request` both run on `develop` and `main`; only `run` and `uses` steps are checked for Vercel
- [x] 10.2 Green: add `main` to both triggers, and `.vercel` back to `.gitignore`
- [x] 10.3 Refactor with every test still green

## 11. Consolidation after the review

- [x] 11.1 Update the README (previews, checks on `main`) and the change document
- [x] 11.2 Reverse proofs for the new rules
- [x] 11.3 Run `pnpm format:check`, `pnpm verify`, `pnpm build`, `pnpm test:e2e`, and `pnpm test:coverage`
- [x] 11.4 Update the pull request text and reply to the review
