## Context

`RiskTable` renders the shared `DataTable`, which already supports a clickable row: `onRowClick` makes the row focusable (`tabIndex=0`), names it with `getRowAriaLabel`, and opens it on click, Enter, or Space. Today the table links only the customer's name, and its action column has "Registrar ligação", which opens a dialog. `RiskCard` shows the band, the reason, the last purchase, the revenue of 12 months, and the date of the calculation. `GET /api/v1/customers/{code}/risk` now adds `factors`: `daysWithoutBuying`, `averageIntervalDays` (nullable), `purchases12m`, `revenueLast3mCents`, `revenuePrevious3mCents`, and `revenueDrop` (0 to 1). The web schemas are strict objects.

## Goals / Non-Goals

**Goals:** row and "Ver cliente" open the profile; the card shows the numbers.

**Non-Goals:** changes to `src/shared/ui` (another task, S3-17, restyles it the same day), the list's columns, the model.

## Decisions

1. **The row uses `DataTable`'s `onRowClick`.** The page passes `onOpenCustomer`, which navigates to the profile, since features do not import each other and the path comes from `customers`. The row's accessible name is "Abrir a ficha de <legal name>".
2. **"Ver cliente" is a link styled as a small secondary button**, named "Ver cliente <legal name>", so it is reachable by Tab and opens in a new tab with the usual gestures. The name link in the Cliente column stays.
3. **Clicks and keys inside the row's own controls stop at them.** "Ver cliente", the name link, and "Registrar ligação" stop the click and the Enter/Space key from reaching the row, so the dialog opens without navigating and a link does not navigate twice.
4. **`factors` is optional in the web schema.** The current web refuses the new field, so the web ships first; the new web without `factors` shows today's card. Strictness stays for every other field.
5. **The card's numbers**, as a description list under the reason: "Pontuação" with two decimals ("2,60"); "Dias sem comprar" ("75 dias", "1 dia"); "Intervalo médio de compra" ("a cada 31 dias", rounded as the reason does, or "Menos de 2 datas de compra em 12 meses"); "Compras em 12 meses"; "Queda dos últimos 3 meses" ("75%", or "Sem queda") with "R$ 2.000,00 contra R$ 8.000,00 nos 3 meses anteriores".

## Risks / Trade-offs

- [S3-17 restyles the portal the same day] → nothing in `src/shared` changes here; a conflict could only touch the class names of `risk-table.tsx` or `risk-card.tsx`.
- [A focusable row with focusable controls inside] → the pattern `DataTable` already ships for the customer search and the order list, whose links stop the row click the same way; the axe audit runs on the page at 390 px.
