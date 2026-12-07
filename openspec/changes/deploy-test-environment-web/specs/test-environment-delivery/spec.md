## ADDED Requirements

### Requirement: Routing on Vercel

The published portal SHALL forward every request under `/api/` to the `pta-api` test environment at `https://distrilux-api.up.railway.app`, keeping the path, SHALL serve the portal (`index.html`) for any other path that is not a built file, except under `/assets/`, where a missing file SHALL answer `404`, SHALL cache files under `/assets/` for a year and never cache `/health.json`.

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

### Requirement: Deploy from main

The portal SHALL be deployed to the Vercel production address by Vercel's Git integration from the `main` branch. The repository MUST NOT turn that integration off, and MUST NOT carry a CI job that deploys to Vercel. "CI — PTA Web" SHALL run its checks on pushes and pull requests to `develop` and to `main`. Previews of other branches and pull requests SHALL be accepted: they stay behind the Vercel team login and never change the production address.

#### Scenario: Push to main

- **WHEN** a commit reaches `main`
- **THEN** Vercel builds it with the project's variables and publishes it on the production address

#### Scenario: Push to develop

- **WHEN** a commit reaches `develop`
- **THEN** "CI — PTA Web" runs the checks only, and the production address does not change

#### Scenario: Release pull request

- **WHEN** a pull request from `develop` into `main` is opened or updated
- **THEN** "CI — PTA Web" runs its checks on it

#### Scenario: Preview of another branch

- **WHEN** a commit reaches a branch other than `main`, or a pull request
- **THEN** Vercel may build a preview behind the team login, and the production address does not change

#### Scenario: Repository configuration

- **WHEN** someone reads `vercel.json` and `ci-web.yml`
- **THEN** Git deployments are not turned off, no step deploys to Vercel, and CI runs on `develop` and `main`
