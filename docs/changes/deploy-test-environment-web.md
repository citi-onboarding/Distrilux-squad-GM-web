---
change_id: deploy-test-environment-web
date: 2026-12-06
status: in-progress
owners: [João Godoy]
tags: [web, delivery, deploy, vercel]
related_adrs: []
openspec_change: openspec/changes/deploy-test-environment-web/
---

# Test environment deploy on Vercel (S2-01, web)

## Objective

Publish the official test environment of S2-01 on Vercel: routing to the Railway API on the same site, the cache and `404` rules of `nginx.conf`, and deploys from `main` through the Vercel Git integration that the manager set up.

The first version (merged in pull request #5) deployed `develop` from a CI job with a Vercel token and turned the Git integration off. The manager had already connected the integration to `main`, and the token did not exist, so the job failed on `develop`. The revision of 2026-12-07 removes the job and keeps the integration.

## Change made

- `vercel.json` (new): rewrites `/api/:path*` to `https://distrilux-api.up.railway.app/api/:path*`, then every other path except `/assets/` to `/index.html` (`/((?!assets/).*)`); `headers` with `Cache-Control: public, max-age=31536000, immutable` on `/assets/(.*)` and `no-store` on `/health.json`, as in `nginx.conf`; Vite, `pnpm build`, and `dist` set in the file; no `git` block, so Vercel's Git integration keeps deploying `main`.
- `.github/workflows/ci-web.yml`: back to its version before pull request #5 (no deploy job, no deploy concurrency rules), with `push` and `pull_request` on `develop` and `main`, so the release pull request is checked.
- `.gitignore` ignores `.vercel` (written by `vercel link` and `vercel env pull`); `package.json` and `pnpm-lock.yaml` unchanged from `develop` before pull request #5 (`yaml` removed).
- `tests/deploy/vercel-config.test.ts` and `tests/deploy/ci-workflow.test.ts` (new), with `tests/deploy/read-repository-file.ts`.
- README section "Published test environment (Vercel)": address, project settings, variables, `CORS_ORIGINS`, previews, how to update the test environment (`develop` → `main`), and the checks of the published portal.
- The ADR index points to ADR-0006 of `pta-api`.

## Resulting behavior

- **Push to `main`:** Vercel builds the commit with the project's variables and publishes it on `https://distrilux-squad-gm-web.vercel.app`.
- **Push to `develop` or `main`, and pull requests into them:** "CI — PTA Web" runs the checks only.
- **Other branches and pull requests on Vercel:** previews behind the Vercel team login, accepted; the production address does not change.
- **Published portal:** `/api/*` reaches the Railway API through the web address; any other path opens the portal; built files such as `/assets/*` and `/health.json` are served as files; a missing file under `/assets/` answers `404`, not the portal; assets are cached for a year and `/health.json` is never cached.

## Impact

- **Screens, API client, and `pta-api` code:** none. `pta-api` ADR-0006 now names `main` as the test environment.
- **Security:** no Vercel token in GitHub; Vercel deploys from its own GitHub connection. The session cookie stays first-party. No secret enters the bundle.
- **CI:** back to the checks only, now also on `main`; `develop` CI is green again after this revision.
- **Not verified here:** the rewrites and headers on the real Vercel; they are checked after the next release to `main` with the README checklist.

## Validations executed

All on branch `feat/s2-01-deploy-web`, 2026-12-06:

- `pnpm exec openspec validate deploy-test-environment-web --strict` → valid.
- `pnpm format:check` → `All matched files use Prettier code style!`.
- `pnpm verify` → exit code `0`: `Test Files 39 passed (39)`, `Tests 336 passed (336)`, OpenSpec `Totals: 9 passed, 0 failed (9 items)`, `skills:check`.
- `pnpm build` → exit code `0`.
- `pnpm test:coverage` → `Tests 336 passed (336)`; all files 96.04% statements, 91.52% branches.
- `pnpm test:e2e` → 9 or 10 of 11 passed; the failures are axe color-contrast checks on the prototype pages (`e2e/customer-profile.spec.ts`), which also fail on the previous commit `a87b661` without this change: `--repeat-each=4` gave `4 failed | 8 passed` on both. Pre-existing and intermittent; not caused by this change.
- Rerun after Cycle 3, 2026-12-07: `pnpm format:check` clean; `pnpm verify` exit `0`, `Tests 339 passed (339)`, OpenSpec `Totals: 9 passed, 0 failed (9 items)`; `pnpm build` exit `0`; `pnpm test:coverage` 96.04% statements, 91.52% branches; `pnpm test:e2e` `11 passed`.
- Revision for `main`, 2026-12-07, on branch `fix/s2-01-vercel-deploy-from-main`: `pnpm format:check` clean; `pnpm verify` exit `0`, `Tests 333 passed (333)`, OpenSpec `Totals: 9 passed, 0 failed (9 items)`; `pnpm build` exit `0`; `pnpm test:coverage` 96.04% statements, 91.52% branches; `pnpm test:e2e` `10 passed`, `1 failed`: the axe contrast check of the design system showcase (`e2e/customer-profile.spec.ts:25`), intermittent (`--repeat-each=4`: `3 failed | 9 passed`) and pre-existing; this revision changes nothing under `src`, `e2e`, or `playwright.config.ts`, and web #2 fixes it with `reducedMotion: "reduce"`.
- TDD evidence:
  - Cycle 1 (routing): Red `Tests 3 failed (3)`; the first Green showed the test could not read files under jsdom, fixed by resolving a path, and Red rechecked without `vercel.json` (`Tests 3 failed (3)`); Green `Tests 3 passed (3)` and `pnpm test` `Tests 329 passed (329)`; Refactor `Tests 329 passed (329)`.
  - Cycle 2 (deploy after CI): Red `Tests 7 failed (7)`; Green `Tests 10 passed (10)` and `pnpm test` `Tests 336 passed (336)`; Refactor (shared file reader) `Tests 336 passed (336)`.
  - Cycle 3 (asset and health rules, from the review, 2026-12-07): Red `Tests 4 failed | 2 passed (6)` (fallback still `/(.*)`, missing asset served the portal, no asset cache, no `no-store`); Green `Tests 6 passed (6)` and `pnpm test` `Tests 339 passed (339)`; Refactor not needed.
  - Cycle 4 (deploy from `main`): Red `Tests 2 failed | 12 passed (14)` (`git.deploymentEnabled: false` still in `vercel.json`, Vercel still named in `ci-web.yml`); Green `Tests 7 passed (7)` and `pnpm test` `Tests 333 passed (333)` (seven workflow tests removed, one added); Refactor not needed.
- Reverse proofs: fifteen deliberate defects (four added with Cycle 3), one at a time, with the files checked by SHA-256 after each restore. All made tests fail:
  - API forwarded to another address (1 failed);
  - portal rule before `/api` (2 failed);
  - Vercel Git deploys on (1 failed);
  - deploy without waiting for the checks (1 failed);
  - deploy on any branch (1 failed);
  - deploy on pull requests (1 failed);
  - deploys allowed to cancel each other (1 failed);
  - a push to `develop` cancels CI (1 failed);
  - CLI not pinned (1 failed);
  - deploy not prebuilt (1 failed);
  - token from a plain variable instead of a secret (1 failed);
  - fallback back to `/(.*)` (2 failed);
  - asset cache rule removed (1 failed);
  - asset cache of one hour (1 failed);
  - `/health.json` with `no-cache` instead of `no-store` (1 failed).
- Cycle 5 (checks on `main`, from the review, 2026-12-07): Red `Tests 3 failed | 7 passed (10)` (both triggers only on `develop`; no `.vercel` in `.gitignore`); Green `Tests 10 passed (10)` and `pnpm test` `Tests 336 passed (336)`; Refactor: the Vercel check reads only `run` and `uses` steps, and the trigger parser handles a missing match for the type checker. Rerun: `pnpm verify` exit `0` (`Tests 336 passed (336)`), `pnpm build` exit `0`, `pnpm test:coverage` 96.04% statements, `pnpm test:e2e` `11 passed`. Reverse proofs: `push` without `main`, `pull_request` without `main`, `.vercel` not ignored, and a `vercel deploy` step each failed 1 test; a comment naming Vercel in the workflow keeps the tests green.
- Reverse proofs for Cycle 4, files checked by SHA-256 after each restore: Git deployments off (1 failed); Git deployments off for `main` only (1 failed); a `vercel deploy` step in `ci-web.yml` (1 failed). The eleven proofs of the removed workflow rules no longer apply.

## Related artifacts

- Proposal: `openspec/changes/deploy-test-environment-web/proposal.md`
- Specification: `openspec/changes/deploy-test-environment-web/specs/test-environment-delivery/spec.md`
- Design: `openspec/changes/deploy-test-environment-web/design.md`
- Tasks: `openspec/changes/deploy-test-environment-web/tasks.md`
- ADR: `pta-api` ADR-0006 (hosting of the test environment). No `pta-web` ADR: the decision is shared and lives in `pta-api`.

## Usage

See the README section "Published test environment (Vercel)".

## Implementation notes

- The Railway address is written in `vercel.json`; if the service changes domain, one line changes.
- The axe contrast failures on the prototype pages are intermittent and pre-existing; they deserve their own investigation.
