## Context

The Painel do comercial (`/painel`, S3-05) keeps its tab in the address (`aba=atrasos`) and reads each tab's data only when the tab is open. `GET /api/v1/indicators/monthly` answers `months` (`month` as `YYYY-MM`, `historyCents`, `erpCents`, `totalCents`, `partial`) and `dataAsOf`. `/carga` renders the "Chega na Sprint 3" state for `ADMINISTRADOR`. `GET /api/v1/historical-load/runs/latest` answers `run: null` or the run with `startedAt`, `finishedAt`, `result`, and its `files`, each with `fileName`, the five counts, `problems` (`rule`, `kind`, `rows`), and `pendingRows` (`rowNumber`, `original` as `{ column, value }`, `reasons` with `rule` and `reason` in English). The portal has no chart library; `DESIGN.md` gives `accent` to the primary chart series and `accent-light` to the secondary.

## Goals / Non-Goals

**Goals:** the monthly tab in `commercial-panel`, a new `historical-load` feature, and the `/carga` page.

**Non-Goals:** the month detail per seller and category, running the load, earlier runs.

## Decisions

1. **A hand-drawn SVG chart, no new dependency.** One bar per month, the history stacked under the ERP, heights relative to the largest total; `accent` for the history and `accent-light` for the ERP, as `DESIGN.md` assigns the primary and secondary series, with a legend in words. The current month is drawn with a dashed outline and labelled "parcial". Month labels are the three-letter month, with the year under each January. The SVG is `role="img"` with an accessible name; the numbers are read from the table "Faturamento por mês" next to it (Mês, Histórico das planilhas, ERP, Total), so nothing depends on colour or on the drawing. Alternative rejected: a chart library for one chart.
2. **The tab follows the panel's pattern:** `aba=evolucao` in the address, the query enabled only on that tab, the same loading, failure, and "Atualizado com a sincronização de…" line, and the same outdated-data warning of the page.
3. **New feature `historical-load`** with its schema, call, query, labels, and the report component; `src/app/routes/historical-load-page.tsx` composes it. The query key is `["historical-load", "latest"]`.
4. **Rules in Portuguese in the feature.** `pta-api` stores the reasons in English; `load-rule-labels.ts` maps each of the 47 rule codes to a short Portuguese label, and an unknown code reads "Outro problema (<code>)", so a new rule never breaks the screen. Kinds read "Corrigida", "Descartada", "Pendente".
5. **Pending rows as disclosure buttons** (`aria-expanded`, testable without relying on the browser's `<details>` behavior): the button "Linha N: <label of the first reason>" stays short on the phone; opening it shows "Linha original" with each column and value ("(vazio)" for `null`) and the reasons. Up to a few hundred rows (305 locally, 9 in the test environment), so no pagination.
6. **A failed run is shown with a warning** "A última carga falhou. Os números podem estar incompletos.", since the API answers the latest run whatever its result.
7. **Numbers** with pt-BR thousands ("15.329"); times in America/Recife as the rest of the portal.

## Risks / Trade-offs

- [Two blues side by side] → the legend and the table carry the meaning; history and ERP rarely share a month (only around October 2026).
- [Personal data in the original lines] → shown only on `/carga`, for the administrator, as the API already restricts.

## Migration Plan

Needs `pta-api` `feat/s3-16-monthly-and-load-report-api`. Rolling back the web restores the two-tab panel and the "Chega na Sprint 3" state of `/carga`.
