---
change_id: add-commercial-panel-screen
date: 2026-12-09
status: in-progress
owners: [Tiago Dias Lins]
tags: [commercial-panel, manager, finance, indicators]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-commercial-panel-screen/
---

# Commercial panel screen (S3-05, web)

## Objective

Replace the "Chega na Sprint 3" state of `/painel` with the real Painel do comercial for the manager and finance (US-013 and US-014): the week's invoicing per seller and per state against the week before, past weeks, and the late customers by portfolio with a way into each profile.

## Change made

- New feature `src/features/commercial-panel/`:
  - `api/`: Zod schemas of `GET /api/v1/indicators/week` and `GET /api/v1/indicators/overdue`, the two calls (`semana` and `vendedor` sent only when set), and the TanStack Query hooks with keys `["commercial-panel", "week", semana]` and `["commercial-panel", "overdue", carteira]`;
  - `lib/panel-week.ts`: Monday check, week shifts, the current Monday in America/Recife, the week the address may ask for, the week labels, the change "▲ 12,5% · R$ 125,00", and the time of the data; `lib/invoicing-rows.ts`: the breakdowns as table rows;
  - `components/`: week navigation, the three cards, the invoicing table, and the overdue list with its portfolio filter (the profile path comes from the page, since features do not import each other).
- `src/app/routes/commercial-panel-page.tsx`: reads and writes `semana`, `aba`, and `carteira` in the address, shows the time of the data, the outdated-data warning of customers and receivables, the two tabs, and the loading and failure states (`PanelTabState`).
- `src/app/router.tsx` routes `/painel` to the page; `src/app/portal-sections.ts` no longer lists the panel among the Sprint 3 areas.
- Tests: `panel-week.test.ts`, `commercial-panel.test.tsx` (MSW, clock fixed on Wednesday 2026-12-09), the Sprint 3 areas, router, and session tests updated, and `e2e/commercial-panel.spec.ts` (both tabs at desktop width and at 390 px, axe).

## Resulting behavior

- `/painel` opens on "Semana" for `GERENTE` and `FINANCEIRO`: "Semana de 07/12 a 09/12/2026 (semana atual, até hoje)", "Faturamento da semana" with "Títulos emitidos na semana", "Semana anterior (30/11 a 02/12)" with "▲"/"▼", the percent with one decimal and the difference ("Sem faturamento na semana anterior" when it was 0), and "Clientes em atraso" with "Ver lista".
- "Semana anterior" and "Próxima semana" move by a week and keep `semana=<Monday>` in the address; the current week has no `semana` and "Próxima semana" is disabled; a typed `semana` that is not a past Monday shows the current week.
- "Por vendedor" and "Por estado" list the week and the previous period in the API's order; a row without a record reads "Sem cadastro sincronizado"; with no invoicing, "Nenhum faturamento nesta semana nem na anterior.".
- "Clientes em atraso" (`aba=atrasos`): "N clientes com títulos vencidos" (singular for one), "Total vencido", the "Carteira" filter (`carteira=<seller>`), and the table Cliente (link to `/clientes/<code>`), Vendedor, Valor vencido, Maior atraso ("N dias", "1 dia"); a customer without a record reads "Cliente sem cadastro sincronizado" without a link.
- The header reads "Atualizado com a sincronização de DD/MM/AAAA às HH:MM" (America/Recife) or "Ainda sem sincronização com o ERP"; "Carregando o painel..." while loading; "Não foi possível carregar o painel." with "Tentar novamente" on failure.

## Impact

- **API contract:** needs `pta-api` `add-commercial-panel-indicators` (S3-05) deployed first; without the new fields the schema refuses the answer and the panel shows the failure state.
- **Security:** no new data beyond what these roles see on Clientes; nothing stored in the browser; `/painel` keeps its roles.
- **Specification:** new `commercial-panel`; `portal-navigation` and `erp-sync` modified (the panel leaves the Sprint 3 areas, and the example of a Sprint 3 area without the warning moves to Contratos e avisos).
- **Out of scope:** the monthly evolution tab, the high-risk customers card, and the contract notices of the prototype; the receivables of each late customer stay on the profile.

## Validations executed

Run on `feat/s3-05-commercial-panel-web` (cut from `develop` at `282602d`) on 2026-12-09:

- OpenSpec: `openspec validate add-commercial-panel-screen --strict` → valid (`8bcf32d`); the first run refused dropping the scenario "Manager opens Clientes em risco and the Painel do comercial" from the modified requirement, so it was kept with the panel's new outcome.
- Red (`1b956d6`): `panel-week.test.ts` failed on the missing module; `commercial-panel.test.tsx` `21 failed`; Sprint 3 areas and router tests passed with the panel out of the list; the e2e web server stopped on the build's typecheck (missing module).
- Green (`82b49f0`, `6467c6c`): one screen test expected a new request when returning to every portfolio, but the cached answer comes back (30 s); the test now checks the address, the list, and the first request. The session test now answers the panel after a manager signs in. `pnpm vitest run src/features/commercial-panel src/app` → `Test Files 17 passed (17)`, `Tests 258 passed (258)`; lint clean; `e2e/commercial-panel.spec.ts` and `e2e/sprint-3-areas.spec.ts` → `4 passed`.
- Refactor (`ed37d31`): `PanelTabState` and `invoicingRows`; `Tests 258 passed (258)`, lint clean, e2e `2 passed`.
- Reverse proofs (21, one at a time): any day as a Monday, the current week in UTC, a future or current week from the address, a percent over a zero week, no down arrow, no decimal, the time in UTC, the week and the portfolio not sent, the query key without the portfolio, "Próxima semana" enabled on the current week, a past week marked current, the current week kept in the address, a blank row without a record, the plural for one customer and for one day, the wrong profile link, a link for a customer without a record, "Ver lista" doing nothing, the panel without the receivables warning, and `/painel` still routed to the Sprint 3 area → `21/21 caught`.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → typecheck, lint, `Test Files 51 passed (51)`, `Tests 543 passed (543)`, OpenSpec `Totals: 13 passed, 0 failed (13 items)`, `skills:check`.
- `pnpm test:coverage` → 96.94% statements, 90.74% branches, 97.28% functions, 97.27% lines.
- `pnpm build` → built (the chunk size warning predates this change).
- `pnpm test:e2e` → `29 passed`.
- Manual check on 2026-12-09 in the browser, against the local `pta-api` of S3-05 in Docker with fictional data (120 customers, 5 portfolios, 12,000 receivables; local database only, removed afterwards): as the manager, `/painel` opened without "Chega na Sprint 3" and with the time of the data; the cards, the two tables of 5 rows, the previous and next week with the address, "Ver lista", the portfolio filter, and the link to the profile behaved as specified; the panel fits a 390 px window; finance sees the panel too.

## Related artifacts

- Proposal: [`openspec/changes/add-commercial-panel-screen/proposal.md`](../../openspec/changes/add-commercial-panel-screen/proposal.md)
- Specifications: [`commercial-panel`](../../openspec/changes/add-commercial-panel-screen/specs/commercial-panel/spec.md), [`portal-navigation` delta](../../openspec/changes/add-commercial-panel-screen/specs/portal-navigation/spec.md), [`erp-sync` delta](../../openspec/changes/add-commercial-panel-screen/specs/erp-sync/spec.md)
- Design: [`design.md`](../../openspec/changes/add-commercial-panel-screen/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/add-commercial-panel-screen/tasks.md)
- API: `pta-api` change `add-commercial-panel-indicators` (S3-05)
- ADR: [ADR-0001](../adr/0001-design-system.md) (design system). No new ADR: the feature is local and reversible, follows the existing layering, and adds no dependency.

## Usage

Sign in as `GERENTE` or `FINANCEIRO` and open "Painel do comercial". Addresses such as `/painel?semana=2026-11-30` or `/painel?aba=atrasos&carteira=<seller>` open a given week or portfolio directly.

## Implementation notes

- The week tab asks only `/week` and the overdue tab only `/overdue`; the header time comes from the active tab's answer.
- The browser's clock decides only when "Próxima semana" is disabled and whether a typed week is in the future; the API refuses a future week anyway.
- Returning to a portfolio seen in the last 30 s shows the cached answer without a new request.
