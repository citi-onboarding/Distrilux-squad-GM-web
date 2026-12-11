## Why

Two small complements of Sprint 3 (S3-16, F16):

- The manager wants the invoicing month by month since January 2025, to compare with the year before (US-015, Should). The Painel do comercial has the tabs "Semana" and "Clientes em atraso" (S3-05) but no monthly view.
- The administrator wants the report of the historical load, which left Sprint 2 (US-012, RN-16): what each spreadsheet read, loaded, corrected, discarded, and left pending, grouped by the kind of problem, and each pending row with its original line and reason. `/carga` still shows "Chega na Sprint 3".

`pta-api` now answers `GET /api/v1/indicators/monthly` and `GET /api/v1/historical-load/runs/latest` (`add-monthly-invoicing-and-load-report`, branch `feat/s3-16-monthly-and-load-report-api`).

## What Changes

- Painel do comercial gains the tab "Evolução mensal" (`aba=evolucao`): a bar chart per month from January 2025 to the current month with the spreadsheet history and the ERP told apart and the current month marked as partial, and the table "Faturamento por mês" with the same numbers.
- `/carga` shows the report of the latest load for `ADMINISTRADOR`: the time and result of the load, each file with Lidas, Carregadas (and how many with correction), Descartadas, and Pendentes, the corrections and discards per kind of problem in Portuguese, and the pending rows, each opening its original line and reason.
- Carga do histórico leaves the list of areas that arrive in Sprint 3.

Out of scope / non-goals:

- The detail of a month per seller and per product category (US-015, second criterion): decided with the task owner to stay out of this 2-point task.
- Running the load from the portal ("Rodar a carga de novo" in the prototype): the load keeps running by command.
- Earlier runs of the load.

## Capabilities

### New Capabilities

- `historical-load-report`: the Carga do histórico screen.

### Modified Capabilities

- `commercial-panel` (from `add-commercial-panel-screen`, not yet archived): adds the monthly evolution tab.
- `portal-navigation`: Carga do histórico is no longer an area that arrives in Sprint 3 (on top of `add-supply-contract-screens`, which must be archived first).

## Impact

- **Users:** the manager and finance see almost two years of invoicing at once; the administrator sees what the load did without reading the database.
- **Code:** new `historical-load` feature; `commercial-panel` gains the monthly call, schema, query, and components; `/painel` gains a tab; `/carga` gets its page.
- **API contract:** consumes the two new `pta-api` routes; both validated with Zod at the feature boundary.
- **Security and privacy:** the pending rows' original lines may hold a CNPJ or a customer's name; the API answers them only to the administrator and the portal shows them only on `/carga`, never in logs or the address.
- **Order of archiving:** `add-commercial-panel-screen` and `add-supply-contract-screens` must be archived before this change.
