## Context

`/painel` is listed for `GERENTE` and `FINANCEIRO` and still renders the "Chega na Sprint 3" state. `pta-api` answers `GET /api/v1/indicators/week?semana=` (totals, `bySeller`, `byState`, `overdueCustomers`, `dataAsOf`) and `GET /api/v1/indicators/overdue?vendedor=` (customers, total, `sellers`, `dataAsOf`), both for these two roles (`pta-api` change `add-commercial-panel-indicators`). The prototype's "Painel do comercial" has the tabs Semana, Clientes em atraso, and Evolução mensal; see proposal.md for what is out of scope.

## Goals / Non-Goals

**Goals:** a new `commercial-panel` feature with its own API calls, schemas, and queries, and a route page in `src/app` that composes it with the outdated-data warning.

**Non-Goals:** shared chart primitives; caching across tabs beyond TanStack Query's defaults.

## Decisions

1. **One feature, `commercial-panel`.** It owns the API calls (`api/`), the Zod schemas, the queries, and the components of both tabs. It does not import `customers`: the page in `src/app` passes the profile path builder to the overdue table, since a feature must not import another feature. Alternative rejected: placing the overdue list in `customers`, which would split one screen across two features.
2. **The address is the state.** `semana`, `aba`, and `carteira` live in the search parameters, read and normalized in the page; the queries take them as inputs, so the query keys carry every input that changes the answer (`["commercial-panel", "week", semana]`, `["commercial-panel", "overdue", carteira]`). Alternative rejected: React state, lost on reload and on the back button.
3. **The browser decides only what the address may ask.** A `semana` is sent only if it is a Monday not after the current week's Monday in America/Recife; otherwise the page asks for the current week (no `semana`). The API still validates and answers `400` for anything else, which the page would show as a failure. The previous and next weeks are computed from the `from` day the API answered, so the browser's clock only decides when "Próxima semana" is disabled and whether a typed `semana` is in the future.
4. **Tables, not bars.** The task asks for tables per seller and per state; the prototype's horizontal bars are left for the monthly evolution task, which needs a chart anyway. Values come in the order the API answers.
5. **Percent with one decimal, from cents.** `(week − previous) / previous`, formatted in `pt-BR`; no percent when the previous week is 0, since the ratio is undefined.
6. **Each tab asks only for its own data.** The week tab asks `/week`; the overdue tab asks `/overdue`; the count of late customers on the week tab comes from `/week`. The overdue list is not prefetched.

## Risks / Trade-offs

- [The API pull request is not deployed with this one] → the week request would answer without `bySeller`, the Zod schema rejects it, and the panel shows the failure state; both pull requests are linked and merged together.
- [A customer moved to another portfolio moves their past invoicing] → decided in `pta-api` (current portfolio); the column is named "Vendedor" as in the prototype.
- [The browser clock is wrong] → only the "Próxima semana" button and typed future weeks depend on it; the API refuses a future week.

## Migration Plan

Deploy `pta-api` first, then `pta-web`. Rolling back the web restores the "Chega na Sprint 3" state; the API change is additive.
