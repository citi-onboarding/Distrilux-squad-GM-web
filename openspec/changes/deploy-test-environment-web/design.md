## Context

See proposal.md (Why). Today:

- `pta-web` builds to `dist/` with `pnpm build`; the public `VITE_*` values are read at build time and validated (`VITE_APP_ENVIRONMENT=test` shows the test strip).
- The API client builds request URLs from `VITE_API_URL`, so setting it to the web address sends every request to `/api/...` on the same site.
- `nginx.conf` already serves `index.html` for unknown paths in the Docker image; Vercel needs the same rule in `vercel.json`.
- "CI — PTA Web" runs on pushes and pull requests to `develop`.
- The Railway service is at `https://distrilux-api.up.railway.app` (`pta-api` ADR-0006). The API checks the `Origin` of state-changing requests, so its `CORS_ORIGINS` must hold the web address.

## Goals / Non-Goals

**Goals:** a repository that the manager can connect to Vercel by following the README, with routing and deploy rules versioned and tested.

**Non-Goals:** the Vercel dashboard itself, the production environment, and the Docker delivery, which stays as it is.

## Decisions

### 1. `vercel.json` rewrites

`/api/:path*` → `https://distrilux-api.up.railway.app/api/:path*`, then `/((?!assets/).*)` → `/index.html`. Vercel serves built files before rewrites, so `/assets/*` and `/health.json` keep working, and the fallback skips `/assets/`, so a missing asset answers `404` instead of the portal, as in `nginx.conf`. `git.deploymentEnabled: false` stops Vercel from building pushes by itself.

`headers` brings back the cache rules of `nginx.conf`: `/assets/(.*)` gets `Cache-Control: public, max-age=31536000, immutable` (file names carry a content hash), and `/health.json` gets `no-store`.

- **Alternative: the browser calls Railway directly.** Rejected in ADR-0006: the cookie would need `SameSite=None`.
- **Alternative: keep the plain `/(.*)` fallback.** Rejected in review: a missing `/assets/*.js` after a deploy would answer the portal with `200`, and the browser would fail on an HTML file instead of a clear `404`.

### 2. A `deploy` job inside "CI — PTA Web"

`ci-web.yml` gets a second job, `deploy`, with `needs: quality`. It runs only when the event is a `push` or a manual start (`workflow_dispatch`) and the ref is `develop`, checks out the same commit as the CI job, and runs `vercel pull`, `vercel build --prod`, and `vercel deploy --prebuilt --prod`. The job has its own `concurrency` group with `cancel-in-progress: false`, and the workflow cancels older runs only for pull requests, so a merge never interrupts a deploy.

- **Alternative: Vercel's Git integration.** Rejected: it deploys before and regardless of CI.
- **Alternative: a separate workflow triggered by `workflow_run`.** Rejected: GitHub starts `workflow_run` workflows only from the default branch (`main`), which receives `develop` only at releases, so merges to `develop` would not deploy.
- **Pull requests:** the job is skipped for them, and GitHub does not give secrets to runs from forks.

### 3. Vercel CLI pinned in the workflow

`pnpm dlx vercel@66.6.0`, a release from 2026-11-20. Pinned so a new CLI release cannot change a deploy; it is not a project dependency, so local installs stay the same size.

### 4. Build variables in the Vercel project

`vercel pull` brings the production variables of the project into the build, so the four `VITE_*` values live in the Vercel dashboard, next to the project they describe. The README lists them.

### 5. Tests read the configuration

Unit tests read `vercel.json` and parse the workflow with `yaml` (new exact development dependency, already in the lockfile through other tools) and check the rules of the spec. Routing on the real Vercel and the first deploy are checked by hand by the manager, with the README checklist.

## Risks / Trade-offs

- [The Railway address is written in `vercel.json`] → if the service is recreated with another domain, a pull request changes one line; ADR-0006 records it.
- [The workflow cannot run until the secrets exist] → it fails with a clear Vercel CLI error; the README lists the secrets first.
- [Manual starts need the CI workflow on the default branch] → `ci-web.yml` already exists on `main`; the manager starts it with "Run workflow" and picks `develop`.
- [Rewrites and headers cannot be tested locally] → checked on the first deploy with the README checklist (deep link, missing asset, headers, sign-in, strip).

## Migration Plan

1. Merge the S2-01 web pull request (strip and date), then this one.
2. The manager follows the README: project, variables, secrets, web address to the API owner, first deploy by hand.
3. The API owner sets `CORS_ORIGINS` on Railway and measures `TRUST_PROXY`.

Rollback: promote the previous deployment in Vercel, or revert the pull request.

## Open Questions

- Which Vercel address the manager picks (the default `*.vercel.app` or another name); it goes into the variables and into `CORS_ORIGINS`.
