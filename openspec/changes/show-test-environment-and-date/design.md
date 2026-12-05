## Context

See proposal.md (Why). Today:

- `src/shared/lib/env` validates the public `VITE_*` values with Zod when the bundle loads; an invalid value throws.
- `src/app/providers.tsx` renders the router inside the query and API client providers; every page, including `/entrar` and the prototypes, is drawn under it.
- `src/app/portal-shell.tsx` passes the fixed `dateLabel` "Terça-feira, 1 de dezembro de 2026" to `AppShell`.
- Recife times are already formatted with `Intl.DateTimeFormat` and `timeZone: "America/Recife"` in `features/erp-sync`.

## Goals / Non-Goals

**Goals:** the strip and the date, testable without a deployed environment.

**Non-Goals:** the Vercel configuration and the deploy workflow (proposal, Out of scope).

## Decisions

### 1. An explicit build variable, `VITE_APP_ENVIRONMENT`

`development` (default), `test`, or `production`, validated in `src/shared/lib/env/schema.ts` with the other public values.

- **Alternative: the Vite mode (`import.meta.env.MODE`).** Rejected: the Vercel test project and the future production both run `vite build`, so both are `production` mode.
- **Alternative: detecting the host name.** Rejected: Vercel preview addresses change per deploy, and a host check would break silently when a domain is added.

### 2. The strip at the application root

A small shared UI piece (`shared/ui`) draws the strip from the environment value it receives, and `src/app/providers.tsx` places it above the router. Every page then shows it without each route knowing about it. It is a plain block in the page flow, not fixed, so the sticky top bar of the portal keeps working, and it uses `role="note"` so screen readers read it once in order instead of announcing it as a live alert.

- **Alternative: inside `AppShell`.** Rejected: the sign-in page and the not-found page do not use the shell, and the strip must be on every page.

### 3. The date formatted in America/Recife, read on every draw

A function in `src/shared/lib/datetime.ts` formats a given instant as the Recife date with `Intl.DateTimeFormat("pt-BR", { dateStyle: "full", timeZone: "America/Recife" })` and capitalizes the first letter. `PortalShell` calls it with the current time each time it draws, so moving to another screen after midnight shows the new day.

- **Alternative: the fixed `-03:00` offset used by `pta-api`.** Not needed in the browser: `Intl` carries the time zone database, and the time zone name documents the intent.
- **Alternative: a timer that redraws the date at midnight.** Rejected: a timer is not worth a label that refreshes on the next navigation, and no request depends on it.

### 4. Tests

- `env` tests: default, accepted values, rejected value.
- Strip: shown for `test`, absent for `development` and `production`, and present on `/entrar` and on a signed-in screen when the app runs with `test`.
- Date: fake clock with `vi.setSystemTime` for today, the Recife date near midnight UTC, and the new day after midnight on the next draw.
- Every machine runs the tests in UTC (`test.env.TZ` in `vite.config.ts`), like CI. A developer machine in -03:00 would otherwise hide a date that ignores America/Recife.

## Risks / Trade-offs

- [A tab left open across midnight keeps the old date until the next draw] → accepted; any navigation or reload fixes it.
- [`VITE_APP_ENVIRONMENT` set on the wrong Vercel project] → the strip appears in production or disappears from test. Mitigation: the deploy pull request documents the variable per project in the README.
- [The strip takes vertical space on small screens] → one short sentence (two lines at 390 px), checked by hand on a `test` build: no horizontal scroll.

## Migration Plan

Merge; local builds and CI keep the default `development` and show no strip. The Vercel test project sets `VITE_APP_ENVIRONMENT=test` in the deploy pull request. Rollback: revert the pull request.
