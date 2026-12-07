# Distrilux

> Related repositories: [Distrilux-squad-GM-api](https://github.com/citi-onboarding/Distrilux-squad-GM-api) (back end and REST API) · [Distrilux-squad-GM-mobile](https://github.com/citi-onboarding/Distrilux-squad-GM-mobile) (mobile app).

A scalable foundation for React single-page applications that consume external APIs. The repository enforces architectural boundaries while providing routing, server-state management, testing, CI, and production-ready static delivery.

## Included

- React 19 and Vite
- React Router with home, route error, and not-found states
- TanStack Query with conservative shared defaults
- TypeScript strict mode
- Tailwind CSS 4 through the official Vite plugin
- ESLint architecture boundaries, kebab-case naming, and no barrel files
- Zod-validated public environment variables and API contracts
- Extensible Fetch API client with timeout, abort, auth hooks, and typed errors
- Vitest, Testing Library, MSW, V8 coverage, Playwright, and axe
- Prettier, Husky, lint-staged, and a basic GitHub Actions check
- Static Docker delivery through an unprivileged Nginx image
- Feature generator for scaffolding new domain modules

## Requirements

- Node.js 22.12 or later
- pnpm 12 or later (enable it with `corepack enable`)
- Docker for container validation

## How to run locally

1. Install the dependencies and create the environment file:
   ```bash
   pnpm install --frozen-lockfile
   cp .env.example .env.local
   ```
   `.env.example` already points `VITE_API_URL=http://localhost:3001` at the API ([Distrilux-squad-GM-api](https://github.com/citi-onboarding/Distrilux-squad-GM-api)).
2. Start the development server:
   ```bash
   pnpm dev
   ```
   The web application is available at `http://localhost:5173`.

## Local setup

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Development is available at [http://localhost:5173](http://localhost:5173).

## Architecture

```text
src/app       Router, providers, routes, and application composition
    ↓
src/features  Independent business capabilities
    ↓
src/shared    Domain-independent infrastructure and primitives
```

ESLint enforces the direction. Features cannot import other features, and shared code cannot import app or feature code. Import concrete modules directly instead of creating `index.ts` barrels.

Read [docs/architecture.md](docs/architecture.md) for the rules and [docs/boilerplate-guide.md](docs/boilerplate-guide.md) for the complete Portuguese guide.

## Environment

All frontend environment values are public and embedded during `vite build`:

| Variable               | Default                 | Purpose                                                                                 |
| ---------------------- | ----------------------- | --------------------------------------------------------------------------------------- |
| `VITE_APP_NAME`        | `Distrilux`             | Browser title and display name                                                          |
| `VITE_APP_URL`         | `http://localhost:5173` | Public application URL                                                                  |
| `VITE_API_URL`         | `http://localhost:3001` | pta-api base URL (no path)                                                              |
| `VITE_APP_ENVIRONMENT` | `development`           | `development`, `test`, or `production`; only `test` shows the "Ambiente de teste" strip |

Never store secrets in `VITE_*` variables. Private keys, privileged credentials, HTTP-only cookie handling, and other protected behavior belong in the backend.

## API and server state

Create the browser adapter and pass it to feature fetchers:

```ts
import { createBrowserApiClient } from "@/shared/lib/api/client";

const apiClient = createBrowserApiClient({
  getAuthHeaders: async () => ({ Authorization: "Bearer <token>" }),
});
```

The core does not implement login, token storage, refresh, redirects, or toast notifications. Features validate external responses with Zod and may expose TanStack Query options while keeping the API client injectable.

## Commands

| Command                   | Purpose                                                          |
| ------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                | Start Vite on port 5173                                          |
| `pnpm build`              | Type-check and create `dist`                                     |
| `pnpm preview`            | Preview `dist` on port 4173                                      |
| `pnpm verify`             | Type-check, lint, and test                                       |
| `pnpm test:coverage`      | Run coverage gates                                               |
| `pnpm test:e2e`           | Run Chromium and axe against the production build                |
| `pnpm gen:feature <name>` | Generate a feature with API, query options, component, and tests |
| `pnpm skills:sync`        | Regenerate the Claude Code mirror of the CITi agent skills       |

## Agent skills

The CITi workflow skills live in `.agents/skills/citi-*`, which is their only authored copy. Codex reads that directory directly. Claude Code discovers skills only under `.claude/skills/`, so the repository generates a mirror there.

That mirror is generated output and is not committed. `pnpm install` and `pnpm install --frozen-lockfile` produce it through `prepare`, so **a clone where dependencies were never installed shows no CITi skills in Claude Code**. Run `pnpm install`, or `pnpm skills:sync` on its own, and they appear.

Edit the skills in `.agents/skills/`, never in the mirror — `pnpm skills:check` fails when the two diverge.

## Static delivery and Docker

The production build is a static SPA. The included Nginx configuration:

- serves generated assets from `dist`;
- falls back to `index.html` for browser routes;
- caches hashed assets for one year;
- exposes `/health.json` with caching disabled.

`/health.json` only confirms that frontend files are being served. Backend and external dependency health must be monitored by their own services.

```bash
docker build -t pta-web .
docker run --rm -p 3000:8080 pta-web
```

## Published test environment (Vercel)

The test environment that the client uses runs on Vercel, deployed from `develop` by the `deploy` job of "CI — PTA Web" after the checks pass ([`pta-api` ADR-0006](https://github.com/citi-onboarding/Distrilux-squad-GM-api/blob/develop/docs/adr/0006-test-environment-hosting.md)). `vercel.json` forwards `/api/*` to `https://distrilux-api.up.railway.app`, serves the portal for every other path except missing files under `/assets/` (which answer `404`), caches `/assets/*` for a year and never caches `/health.json`, and stops Vercel from deploying commits by itself.

### Setup (once, by a Vercel and GitHub organization admin)

1. **Create the project** in the organization's Vercel team: either import `citi-onboarding/Distrilux-squad-GM-web` in the Vercel dashboard, or run `pnpm dlx vercel@66.6.0 link` from the repository root. Keep the root directory `.`; `vercel.json` already sets Vite, `pnpm build`, and `dist`. In **Settings → General**, set the Node.js version to 22.x.
2. **Note the production address** in **Settings → Domains**, for example `https://<project>.vercel.app`. It is called `<web address>` below.
3. **Set the environment variables** in **Settings → Environment Variables**, for the Production environment:

   | Variable               | Value           |
   | ---------------------- | --------------- |
   | `VITE_APP_NAME`        | `DistriLux`     |
   | `VITE_APP_URL`         | `<web address>` |
   | `VITE_API_URL`         | `<web address>` |
   | `VITE_APP_ENVIRONMENT` | `test`          |

   `VITE_API_URL` is the web address on purpose: the browser calls `/api` on the same site, and Vercel forwards it to Railway.

4. **Add the GitHub secrets** in the repository **Settings → Secrets and variables → Actions**:

   | Secret              | Where to find it                                                                              |
   | ------------------- | --------------------------------------------------------------------------------------------- |
   | `VERCEL_TOKEN`      | Vercel **Account Settings → Tokens**, scoped to the organization's team                       |
   | `VERCEL_ORG_ID`     | Vercel team **Settings → General → Team ID** (or `orgId` in `.vercel/project.json`)           |
   | `VERCEL_PROJECT_ID` | Vercel project **Settings → General → Project ID** (or `projectId` in `.vercel/project.json`) |

   `.vercel/` is ignored by Git; never commit it or the token.

5. **Send `<web address>` to the `pta-api` owner**, who sets it as `CORS_ORIGINS` on Railway. Without it, the API refuses sign-in from the portal.
6. **Start the first deploy:** **Actions → "CI — PTA Web" → Run workflow**, branch `develop`. Both jobs must end green. Later merges to `develop` deploy by themselves.

### Checking the published portal

- `<web address>/entrar` shows the "Ambiente de teste" strip above the sign-in form.
- Opening `<web address>/clientes` directly loads the portal (and asks to sign in), not a Vercel 404.
- Signing in with a test user opens the home screen with today's date and the ERP sync indicator; reloading the page keeps the session.
- `<web address>/health.json` answers `200` with `Cache-Control: no-store`.
- `<web address>/assets/missing.js` answers `404`, and a real file under `/assets/` (see the page source) answers with `Cache-Control: public, max-age=31536000, immutable`:

  ```bash
  curl -sI <web address>/assets/missing.js | head -1
  curl -sI <web address>/health.json | grep -i cache-control
  ```

If the deploy job fails at `vercel pull`, a secret is missing or wrong. To roll back, promote the previous deployment in the Vercel dashboard.

See [docs/future-improvements.md](docs/future-improvements.md) for intentionally deferred repository and product decisions.
