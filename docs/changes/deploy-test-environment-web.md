---
change_id: deploy-test-environment-web
date: 2026-12-06
status: in-progress
owners: [João Godoy]
tags: [web, delivery, deploy, vercel, ci]
related_adrs: []
openspec_change: openspec/changes/deploy-test-environment-web/
---

# Test environment deploy on Vercel (S2-01, web)

## Objective

Leave `pta-web` ready for the manager to publish the official test environment of S2-01 on Vercel: routing to the Railway API on the same site, deploys only from `develop` after CI passes, and one setup list.

## Change made

- `vercel.json` (new): rewrites `/api/:path*` to `https://distrilux-api.up.railway.app/api/:path*`, then every other path except `/assets/` to `/index.html` (`/((?!assets/).*)`); `headers` with `Cache-Control: public, max-age=31536000, immutable` on `/assets/(.*)` and `no-store` on `/health.json`, as in `nginx.conf`; `git.deploymentEnabled: false`; Vite, `pnpm build`, and `dist` set in the file.
- `.github/workflows/ci-web.yml`:
  - new `deploy` job: `needs: [quality]`, runs only for a push or a manual start on `develop`, own `concurrency` group without cancelling, Vercel token, organization, and project from GitHub secrets, then `vercel pull`, `vercel build --prod`, and `vercel deploy --prebuilt --prod` with `vercel@66.6.0`;
  - the workflow cancels older runs only for pull requests;
  - the example `VITE_*` values of the checks moved from the workflow into the `quality` job, so the deploy builds with the Vercel project's values instead of `localhost`.
- `tests/deploy/vercel-config.test.ts` and `tests/deploy/deploy-workflow.test.ts` (new), with `tests/deploy/read-repository-file.ts`; `yaml` 2.9.0 as an exact development dependency.
- README section "Published test environment (Vercel)": setup by an organization admin (project, Node 22, variables, GitHub secrets, web address to the API owner, first deploy) and the checks of the published portal.
- `.gitignore` ignores `.vercel/`; the ADR index points to ADR-0006 of `pta-api`.

## Resulting behavior

- **Push to `develop`:** the CI checks run; if they pass, the same commit is built with the Vercel project's variables and deployed to production on Vercel. If they fail, nothing is deployed.
- **Pull request:** the CI checks run; the deploy job is skipped.
- **Manual start of "CI — PTA Web":** deploys only when started on `develop`.
- **Two merges in a row:** the second deploy waits for the first; a push no longer cancels a running CI on `develop`.
- **Published portal:** `/api/*` reaches the Railway API through the web address; any other path opens the portal; built files such as `/assets/*` and `/health.json` are served as files; a missing file under `/assets/` answers `404`, not the portal; assets are cached for a year and `/health.json` is never cached.
- **Vercel's Git integration:** does not deploy commits.

## Impact

- **Screens, API client, and `pta-api`:** none.
- **Security:** the Vercel token is a GitHub secret, used only by the deploy job, which never runs for pull requests. The session cookie stays first-party. No secret enters the bundle.
- **CI:** pull request runs are unchanged; runs on `develop` gain the deploy job, which fails until the manager adds the secrets.
- **Not verified here:** the job on GitHub, and the rewrites and headers on the real Vercel; both are in the README checklist for the first deploy.

## Validations executed

All on branch `feat/s2-01-deploy-web`, 2026-12-06:

- `pnpm exec openspec validate deploy-test-environment-web --strict` → valid.
- `pnpm format:check` → `All matched files use Prettier code style!`.
- `pnpm verify` → exit code `0`: `Test Files 39 passed (39)`, `Tests 336 passed (336)`, OpenSpec `Totals: 9 passed, 0 failed (9 items)`, `skills:check`.
- `pnpm build` → exit code `0`.
- `pnpm test:coverage` → `Tests 336 passed (336)`; all files 96.04% statements, 91.52% branches.
- `pnpm test:e2e` → 9 or 10 of 11 passed; the failures are axe color-contrast checks on the prototype pages (`e2e/customer-profile.spec.ts`), which also fail on the previous commit `a87b661` without this change: `--repeat-each=4` gave `4 failed | 8 passed` on both. Pre-existing and intermittent; not caused by this change.
- Rerun after Cycle 3, 2026-12-07: `pnpm format:check` clean; `pnpm verify` exit `0`, `Tests 339 passed (339)`, OpenSpec `Totals: 9 passed, 0 failed (9 items)`; `pnpm build` exit `0`; `pnpm test:coverage` 96.04% statements, 91.52% branches; `pnpm test:e2e` `11 passed`.
- TDD evidence:
  - Cycle 1 (routing): Red `Tests 3 failed (3)`; the first Green showed the test could not read files under jsdom, fixed by resolving a path, and Red rechecked without `vercel.json` (`Tests 3 failed (3)`); Green `Tests 3 passed (3)` and `pnpm test` `Tests 329 passed (329)`; Refactor `Tests 329 passed (329)`.
  - Cycle 2 (deploy after CI): Red `Tests 7 failed (7)`; Green `Tests 10 passed (10)` and `pnpm test` `Tests 336 passed (336)`; Refactor (shared file reader) `Tests 336 passed (336)`.
  - Cycle 3 (asset and health rules, from the review, 2026-12-07): Red `Tests 4 failed | 2 passed (6)` (fallback still `/(.*)`, missing asset served the portal, no asset cache, no `no-store`); Green `Tests 6 passed (6)` and `pnpm test` `Tests 339 passed (339)`; Refactor not needed.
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
