## ADDED Requirements

### Requirement: Routing on Vercel

The published portal SHALL forward every request under `/api/` to the `pta-api` test environment at `https://distrilux-api.up.railway.app`, keeping the path, SHALL serve the portal (`index.html`) for any other path that is not a built file, except under `/assets/`, where a missing file SHALL answer `404`, SHALL cache files under `/assets/` for a year and never cache `/health.json`, and MUST NOT be deployed by Vercel's own Git integration.

#### Scenario: API request through the web address

- **WHEN** the browser requests `/api/v1/auth/me` on the web address
- **THEN** the request is forwarded to `https://distrilux-api.up.railway.app/api/v1/auth/me`

#### Scenario: Deep link to a portal screen

- **WHEN** a user opens `/clientes` directly on the web address
- **THEN** the portal is served and the router draws the screen

#### Scenario: Missing asset

- **WHEN** the browser asks for a file under `/assets/` that the build does not have
- **THEN** the answer is `404`, not the portal

#### Scenario: Asset cache

- **WHEN** the browser downloads a built file under `/assets/`
- **THEN** the answer has `Cache-Control: public, max-age=31536000, immutable`

#### Scenario: Health file

- **WHEN** someone asks for `/health.json`
- **THEN** the answer has `Cache-Control: no-store`

#### Scenario: No deploy from Vercel's Git integration

- **WHEN** a commit is pushed to the repository
- **THEN** Vercel does not build or deploy it by itself

### Requirement: Deploy after CI

The portal SHALL be deployed to the Vercel production target only by the deploy job of "CI — PTA Web", which runs after the CI checks pass for a push to `develop`, or for a run started by hand on `develop`, and deploys the commit those checks ran on. Two deploys MUST NOT run at the same time.

#### Scenario: CI passes on develop

- **WHEN** "CI — PTA Web" succeeds for a push to `develop`
- **THEN** the deploy job builds and deploys the commit that CI checked

#### Scenario: CI fails

- **WHEN** "CI — PTA Web" fails for a push to `develop`
- **THEN** nothing is deployed

#### Scenario: Pull request

- **WHEN** "CI — PTA Web" runs for a pull request
- **THEN** nothing is deployed

#### Scenario: Started by hand

- **WHEN** someone starts "CI — PTA Web" by hand
- **THEN** it deploys only if it was started on `develop`

#### Scenario: Two merges in a row

- **WHEN** a second deploy starts while the first is running
- **THEN** the second waits for the first to finish
