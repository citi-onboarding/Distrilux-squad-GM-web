## Why

S2-01 publishes the official test environment. `pta-api` is ready for Railway at `https://distrilux-api.up.railway.app` (`pta-api` ADR-0006); `pta-web` goes to Vercel. The Vercel project is created by the manager, who has the organization permission, so the repository must hold everything else, ready for him:

- **Routing.** The browser must reach the API through the web address (`/api/*` forwarded to Railway), so the session cookie stays first-party, and deep links such as `/clientes` must open the portal instead of a Vercel 404.
- **Deploy only after CI.** Vercel would otherwise build every push by itself, including code that failed CI.
- **Setup steps.** The manager needs one list: create and link the project, set the variables and the GitHub secrets, give the API owner the web address, and check the first deploy.

## What Changes

- New `vercel.json`: forwards `/api/*` to the Railway API keeping the path, serves `index.html` for every other path that is not a file (a missing file under `/assets/` answers `404`), keeps the cache rules of `nginx.conf` (assets for a year, `/health.json` never), and turns off Vercel's own Git deployments.
- New `deploy` job in `.github/workflows/ci-web.yml`: after the CI checks pass for a push to `develop`, it builds that same commit with the Vercel CLI and deploys it to production on Vercel. Starting the CI by hand on `develop` also deploys, for the first deploy. Deploys never overlap, and a push to `develop` no longer cancels a running CI.
- Tests that read `vercel.json` and the CI workflow, so a change that breaks these rules fails CI.
- `yaml` becomes a development dependency, for the workflow test.
- README section "Published test environment (Vercel)", written for the manager.

### Out of scope

- Creating the Vercel project, its variables, and the GitHub secrets (the manager, following the README).
- Any change to screens, the API client, or the `pta-api` repository.
- The future production environment from `main`.

## Capabilities

### New Capabilities

- `test-environment-delivery`: how `pta-web` is routed and deployed in the published test environment.

### Modified Capabilities

None.

## Impact

- **Business:** the client opens one address for the test portal, updated after each merge to `develop`.
- **Security:** the Vercel token lives only in GitHub secrets. The API is reached through the web address, so the cookie stays `SameSite=Lax`. No secret enters the bundle: every `VITE_*` value is public.
- **API contract:** none.
- **Configuration:** Vercel project variables `VITE_APP_NAME`, `VITE_APP_URL`, `VITE_API_URL` (both the web address), and `VITE_APP_ENVIRONMENT=test`; GitHub secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
