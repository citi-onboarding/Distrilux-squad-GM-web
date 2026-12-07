## Context

See proposal.md (Why). Today:

- `pta-web` builds to `dist/` with `pnpm build`; the public `VITE_*` values are read at build time and validated (`VITE_APP_ENVIRONMENT=test` shows the test strip).
- The API client builds request URLs from `VITE_API_URL`, so setting it to the web address sends every request to `/api/...` on the same site.
- `nginx.conf` already serves `index.html` for unknown paths in the Docker image; Vercel needs the same rule in `vercel.json`.
- "CI — PTA Web" runs on pushes and pull requests to `develop`.
- The Railway service is at `https://distrilux-api.up.railway.app` (`pta-api` ADR-0006). The API checks the `Origin` of state-changing requests, so its `CORS_ORIGINS` must hold the web address.
- The manager created the Vercel project at `https://distrilux-squad-gm-web.vercel.app` and connected its Git integration to `main`: every push to `main` deploys to production, with no token in GitHub.

## Goals / Non-Goals

**Goals:** `vercel.json` routes the published portal like `nginx.conf`, and the repository works with the manager's Git integration on `main`.

**Non-Goals:** the Vercel dashboard itself, the production environment, and the Docker delivery, which stays as it is.

## Decisions

### 1. `vercel.json` rewrites and headers

`/api/:path*` → `https://distrilux-api.up.railway.app/api/:path*`, then `/((?!assets/).*)` → `/index.html`. Vercel serves built files before rewrites, so `/assets/*` and `/health.json` keep working, and the fallback skips `/assets/`, so a missing asset answers `404` instead of the portal, as in `nginx.conf`.

`headers` brings back the cache rules of `nginx.conf`: `/assets/(.*)` gets `Cache-Control: public, max-age=31536000, immutable` (file names carry a content hash), and `/health.json` gets `no-store`.

- **Alternative: the browser calls Railway directly.** Rejected in ADR-0006: the cookie would need `SameSite=None`.
- **Alternative: keep the plain `/(.*)` fallback.** Rejected in review: a missing `/assets/*.js` after a deploy would answer the portal with `200`, and the browser would fail on an HTML file instead of a clear `404`.

### 2. Vercel's Git integration deploys `main`

The test environment follows `main` for both projects (`pta-api` ADR-0006). Vercel builds each push to `main` with the variables of the project; `vercel.json` has no `git` block, and "CI — PTA Web" keeps its `develop` version, with no deploy job.

- **Alternative: a CI job deploys `develop` after the checks (first version of this change).** Replaced: it needed a Vercel token in GitHub secrets, turned off the integration the manager set up, and failed on `develop` while the secrets did not exist.
- **Alternative: the Git integration on `develop`.** Not chosen by the team: `main` keeps the portal and the API on the same reviewed release.
- **Checks on `main`:** "CI — PTA Web" runs on pushes and pull requests to `develop` and `main`, so the release pull request is checked before Vercel publishes `main`. Vercel itself does not wait for CI.
- **Previews accepted:** Vercel also builds previews of other branches and pull requests. They build with the schema defaults, stay behind the Vercel team login, and never change the production address; limiting deployments to `main` was not chosen because a wrong branch pattern could also stop `main`, and it can only be checked on the real Vercel.
- **`.vercel/` stays ignored:** `vercel link` and `vercel env pull` write project IDs and variable values there.

### 3. Tests read the configuration

Unit tests read `vercel.json` and `ci-web.yml` as files and check the rules of the spec (only `run` and `uses` steps are checked for Vercel, so a comment cannot break the test); `yaml` is no longer needed. Routing on the real Vercel is checked with the README checklist after each release to `main`.

## Risks / Trade-offs

- [The Railway address is written in `vercel.json`] → if the service is recreated with another domain, a pull request changes one line; ADR-0006 records it.
- [The portal changes only when `develop` reaches `main`] → before the homologation and the final presentation, someone opens the `develop` → `main` pull request; the README says so.
- [Previews have no production variables] → their sign-in does not reach the test API; they are for the team only, behind the Vercel login, and can be turned off in the dashboard.
- [Rewrites and headers cannot be tested locally] → checked after the first release to `main` with the README checklist (deep link, missing asset, headers, sign-in, strip).

## Migration Plan

1. Merge this pull request into `develop` before the next `develop` → `main` release; otherwise the merged `git.deploymentEnabled: false` would stop the manager's integration.
2. Open the `develop` → `main` pull request; Vercel deploys `main`.
3. The API owner moves the Railway service to `main` after the same release (ADR-0006) and keeps `CORS_ORIGINS` on the web address.

Rollback: promote the previous deployment in Vercel, or revert the pull request.

## Open Questions

None.
