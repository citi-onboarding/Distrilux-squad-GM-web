## Why

S2-01 publishes the official test environment. `pta-api` is ready for Railway at `https://distrilux-api.up.railway.app` (`pta-api` ADR-0006); `pta-web` goes to Vercel. The manager created the Vercel project and connected its Git integration to `main`, so the repository must hold the routing and work with that integration:

- **Routing.** The browser must reach the API through the web address (`/api/*` forwarded to Railway), so the session cookie stays first-party, and deep links such as `/clientes` must open the portal instead of a Vercel 404.
- **Deploy from `main`.** Each push to `main` deploys the portal; the first version of this change turned the integration off and deployed `develop` from CI with a token that does not exist, so `develop` CI failed.
- **Setup steps.** One list: the project variables, the web address for the API owner, and the checks after a release.

## What Changes

- New `vercel.json`: forwards `/api/*` to the Railway API keeping the path, serves `index.html` for every other path that is not a file (a missing file under `/assets/` answers `404`), and keeps the cache rules of `nginx.conf` (assets for a year, `/health.json` never). It does not turn off Vercel's Git deployments.
- `.github/workflows/ci-web.yml` keeps its `develop` version: no deploy job.
- Tests that read `vercel.json` and the CI workflow, so a change that breaks these rules fails CI.
- README section "Published test environment (Vercel)": deploy from `main`, variables, checks.

### Out of scope

- Creating the Vercel project and its variables (done by the manager).
- Any change to screens, the API client, or the `pta-api` repository.
- The future production environment, which needs its own decision now that `main` is the test environment.

## Capabilities

### New Capabilities

- `test-environment-delivery`: how `pta-web` is routed and deployed in the published test environment.

### Modified Capabilities

None.

## Impact

- **Business:** the client opens one address for the test portal, updated after each release from `develop` to `main`.
- **Security:** no Vercel token in GitHub; Vercel deploys from its own GitHub connection. The API is reached through the web address, so the cookie stays `SameSite=Lax`. No secret enters the bundle: every `VITE_*` value is public.
- **API contract:** none.
- **Configuration:** Vercel project variables `VITE_APP_NAME`, `VITE_APP_URL`, `VITE_API_URL` (both the web address), and `VITE_APP_ENVIRONMENT=test`; no GitHub secret.
