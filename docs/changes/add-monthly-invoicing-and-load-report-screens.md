---
change_id: add-monthly-invoicing-and-load-report-screens
date: 2026-12-11
status: in-progress
owners: [Tiago Dias Lins]
tags: [commercial-panel, historical-load, charts]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-monthly-invoicing-and-load-report-screens/
---

# Monthly evolution and the historical load report (S3-16, web)

## Objective

Two small complements of Sprint 3. The manager sees the invoicing month by month since January 2025 in a new tab of the Painel do comercial (US-015, Should), with the spreadsheet history and the ERP told apart and a title in both counted once (RN-09). The administrator sees, in Carga do histórico, what the load of the legacy spreadsheets read, loaded, corrected, discarded, and left pending, grouped by the kind of problem, with each pending row's original line (US-012, RN-16), which replaces the "Chega na Sprint 3" state of `/carga`.

## Change made

- `src/features/commercial-panel/`:
  - `api/`: the Zod schema of `GET /api/v1/indicators/monthly`, `fetchMonthlyInvoicing`, and `useMonthlyInvoicingQuery` (key `["commercial-panel", "monthly"]`, enabled only on its tab).
  - `lib/panel-month.ts`: "mar/2025", "dez/2026 (parcial)", and the three letters for the chart.
  - `components/monthly-chart.tsx`: a hand-drawn SVG (no chart dependency): one stacked bar per month, history in `accent` under the ERP in `accent-light` (DESIGN.md), the partial month dashed and labelled "parcial", the year under each January; `role="img"` named "Gráfico do faturamento por mês", inside a keyboard-reachable horizontal scroll from 640 px, with the legend "Histórico das planilhas" and "ERP" as a list.
  - `components/monthly-table.tsx`: "Faturamento por mês" (Mês, Histórico das planilhas, ERP, Total).
- New feature `src/features/historical-load/`:
  - `api/`: the Zod schema of `GET /api/v1/historical-load/runs/latest`, `fetchLatestHistoricalLoad`, and `useLatestHistoricalLoadQuery` (key `["historical-load", "latest"]`).
  - `lib/load-labels.ts`: a Portuguese label for each of the 47 rules of the load ("Outro problema (<code>)" for an unknown one), the kinds, and counts with pt-BR thousands.
  - `components/load-file-section.tsx`: one named section per file with four `KpiCard`, the table "Correções e descartes por tipo de problema", and the pending rows as disclosure buttons (`aria-expanded`) that open the original line ("(vazio)" when empty) and the reasons.
- `src/app/routes/commercial-panel-page.tsx`: the third tab "Evolução mensal" (`aba=evolucao`), with the panel's time of the data, loading, failure, and outdated-data warning.
- `src/app/routes/historical-load-page.tsx` (new), `router.tsx` (`/carga`), and `portal-sections.ts` (Carga leaves the Sprint 3 areas).
- Tests: `panel-month.test.ts`, `load-labels.test.ts`, `commercial-panel.test.tsx` (monthly block), `historical-load.test.tsx`, `sprint-3-areas.test.tsx` and `router.test.tsx` updated, `portal-fixtures.ts` gains `emptyHistoricalLoadHandlers()`; `e2e/commercial-panel.spec.ts` covers the third tab and `e2e/historical-load.spec.ts` is new.

## Resulting behavior

- Painel do comercial → "Evolução mensal": "Faturamento por mês, de janeiro de 2025 até o mês atual.", the chart and its legend, "Um título que está no histórico e no ERP conta uma vez, pelo ERP.", and the table; only the monthly route is asked on that tab.
- `/carga` (`ADMINISTRADOR`): "Última carga em DD/MM/AAAA às HH:MM" (America/Recife), a warning when the latest load failed, and one section per file (Lidas, Carregadas with "N com correção", Descartadas, Pendentes; problems in Portuguese with Corrigida / Descartada / Pendente; "Pendências", each "Linha N: <reason>" opening "Linha original"); "A carga do histórico ainda não rodou." before the first load; loading and "Não foi possível carregar a carga do histórico." with "Tentar novamente". No outdated-data warning.

## Impact

- **API contract:** needs the `pta-api` pull request of S3-16 (`add-monthly-invoicing-and-load-report`, branch `feat/s3-16-monthly-and-load-report-api`) deployed first.
- **Security and privacy:** the original lines of pending rows may hold a CNPJ or a customer's name; the API sends them only to the administrator, and the portal shows them only on `/carga`, never in the address or the logs.
- **Dependencies:** none added; the chart is SVG.
- **Specification:** new `historical-load-report`; `commercial-panel` gains a requirement (on top of `add-commercial-panel-screen`); `portal-navigation` modified on top of `add-supply-contract-screens`. Both must be archived first.

## Validations executed

Run on `feat/s3-16-monthly-and-load-report-web` (cut from `develop` at `b0a3bdf`) on 2026-12-11:

- OpenSpec: `openspec validate add-monthly-invoicing-and-load-report-screens --strict` → valid (`15e2850`).
- Cycle 1, Evolução mensal:
  - Red (`7cf04e5`): `Test Files 2 failed | 1 passed (3)`, `Tests 5 failed | 51 passed (56)` (`panel-month` not found; no tab "Evolução mensal"). "Waits for the API before showing the months" passed vacuously, since the week tab also shows "Carregando o painel..."; it now also requires the monthly tab to be selected and failed (`92fb393`).
  - A mistake of the editing script duplicated a block of `commercial-panel.test.tsx` in `7cf04e5` and `92fb393` (the overdue table checks and the "time, loading, and failure" block appeared twice; the 56 counted those twice). The file was rebuilt with only the S3-16 additions over `develop`, and the fix went in with the Green.
  - Green (`c669ad6`): `Test Files 3 passed (3)`, `Tests 50 passed (50)`; lint clean.
  - Refactor (`8a78a12`): the outline top of the partial month named once; `Tests 50 passed (50)`.
- Cycle 2, Carga do histórico:
  - Red (`f6e5160`): `Test Files 3 failed | 1 passed (4)`, `Tests 14 failed | 45 passed (59)` (`load-labels` not found; `/carga` still in Sprint 3).
  - Green (`d28f2bd`): `Test Files 4 passed (4)`, `Tests 63 passed (63)`; lint clean. The 47 rule labels were checked against `pta-api` `historical-load-rules.ts`: none missing, none extra.
  - Refactor (`d10d0d5`): one page frame for the four states; `Tests 58 passed (58)`.
- Playwright + axe (`1dadb5b`): the three tabs of the panel and `/carga` with a pending row opened, at 1280 px and 390 px → `4 passed`.
- Reverse proofs (26): partial month, month names, history and total columns, every bar partial, the chart's and the legend's names, the tab from the address, the week asked on the monthly tab, the monthly time, the RN-09 note; the unknown rule, the kinds, the thousands, the corrections count, rows open from the start, the empty cell, the row without its reason, no pending message, the problems' order, the section's name, the failure warning, the time in UTC, the never-ran message, the retry, `/carga` back to Sprint 3 → `26/26 caught`.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → typecheck, lint, `Test Files 67 passed (67)`, `Tests 744 passed (744)`, OpenSpec `Totals: 18 passed, 0 failed (18 items)`, `skills:check`.
- `pnpm test:coverage` → 97.25% statements, 89.84% branches, 98.26% functions, 97.69% lines.
- `pnpm build` → built; `pnpm test:e2e` → `45 passed`.
- Manual check in the browser on 2026-12-11 against the local API in Docker (`feat/s3-16-monthly-and-load-report-api`) with the real load of the local database (1 run): the manager's Evolução mensal with 24 months and "parcial" on December 2026, and the history of March 2025 (R$ 1.209.676,80), December 2025 (R$ 2.278.652,13), and September 2026 (R$ 2.214.614,66) equal to an aggregate query of the database; the administrator's Carga do histórico with the counts of the local load (139/120/126/16/3, 15.359/15.329/15.354/30/0, 8.313/7.964/2.007/47/302) and a pending row opened. Confirmed by the task owner; the response times were not measured.

## Related artifacts

- Proposal: [`openspec/changes/add-monthly-invoicing-and-load-report-screens/proposal.md`](../../openspec/changes/add-monthly-invoicing-and-load-report-screens/proposal.md)
- Specifications: [`historical-load-report`](../../openspec/changes/add-monthly-invoicing-and-load-report-screens/specs/historical-load-report/spec.md), [`commercial-panel` delta](../../openspec/changes/add-monthly-invoicing-and-load-report-screens/specs/commercial-panel/spec.md), [`portal-navigation` delta](../../openspec/changes/add-monthly-invoicing-and-load-report-screens/specs/portal-navigation/spec.md)
- Design: [`design.md`](../../openspec/changes/add-monthly-invoicing-and-load-report-screens/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/add-monthly-invoicing-and-load-report-screens/tasks.md)
- Panel: [`add-commercial-panel-screen.md`](add-commercial-panel-screen.md) (S3-05)
- API: `pta-api` change `add-monthly-invoicing-and-load-report` (S3-16)
- ADR: [ADR-0001](../adr/0001-design-system.md). No new ADR: the chart is one SVG component that follows the design system, and no dependency was added.

## Usage

Painel do comercial → "Evolução mensal" (`/painel?aba=evolucao`) for the manager and finance; Carga do histórico (`/carga`) for the administrator.

## Implementation notes

- **Out of scope, decided with the task owner:** the month detail per seller and per product category (US-015, second criterion) and running the load from the portal ("Rodar a carga de novo").
- The chart keeps 640 px of width and scrolls inside its own box on narrow screens; the page itself never scrolls sideways (checked at 390 px).
- Two blues side by side carry no meaning alone: the legend names them and the table gives every number.
