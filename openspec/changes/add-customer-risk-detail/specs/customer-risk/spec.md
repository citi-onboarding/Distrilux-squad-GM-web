## MODIFIED Requirements

### Requirement: Risk list

`/risco` SHALL show "Clientes em risco" to `GERENTE` and `VENDEDOR`, with the subtitle "Clientes com risco alto e médio de deixar de comprar, de todas as carteiras." for the manager and "Clientes da sua carteira com risco de deixar de comprar." for the seller. The page SHALL list the customers the API answers, in its order, in a table with the columns Cliente (legal name linking to the profile, and the code), Vendedor (manager only), Faixa ("Alto" or "Médio"), Motivo, Última compra (`DD/MM/AAAA`), Faturamento 12 meses (reais), Última ligação, and the actions "Ver cliente" and "Registrar ligação" on each row. The whole row SHALL open the customer's profile (`/clientes/<code>`) when clicked or when focused and Enter is pressed, and "Ver cliente" SHALL be a link to the same profile, reachable by keyboard. "Registrar ligação" SHALL open its dialog without opening the profile, by click or by keyboard. The last call SHALL read "DD/MM/AAAA às HH:MM · <name> · <result>" in America/Recife, or "Nenhuma". For the manager, the filters "Carteira" ("Todas as carteiras" and each portfolio the API answers) and "Segmento" ("Todos os segmentos" and each segment) SHALL ask the API again and be kept in the address (`carteira`, `segmento`). When the list is empty, the page SHALL read "Nenhum cliente em risco na sua carteira." for the seller and "Nenhum cliente em risco." for the manager. While loading, it SHALL show "Carregando clientes em risco..."; on failure, "Não foi possível carregar os clientes em risco." with "Tentar novamente".

#### Scenario: Manager sees every portfolio

- **WHEN** a manager opens `/risco` and the API answers Elétrica Fictícia Um (C0001, Ana Lúcia, Alto, last purchase 2026-09-30, R$ 12.000,00, last call on 2026-12-10 at 12:00 UTC by Fernanda Cavalcanti, talked) and Comercial Fictícia Dois (C0002, Bruno, Médio, no call)
- **THEN** the table shows both rows in that order with those values, the first last call reads "10/12/2026 às 09:00 · Fernanda Cavalcanti · Conversou com o cliente", the second "Nenhuma", and the name links to `/clientes/C0001`

#### Scenario: The whole row opens the profile

- **WHEN** a manager clicks the reason of the row of C0001, or focuses that row and presses Enter
- **THEN** the portal opens `/clientes/C0001`

#### Scenario: Ver cliente opens the profile

- **WHEN** a seller activates "Ver cliente" on the row of C0001, by click or by keyboard
- **THEN** the portal opens `/clientes/C0001`

#### Scenario: Registrar ligação stays on the list

- **WHEN** the user clicks "Registrar ligação" on a row, or focuses it and presses Enter
- **THEN** the dialog opens and the address stays `/risco`

#### Scenario: Seller sees only their portfolio

- **WHEN** a seller opens `/risco`
- **THEN** the page has the seller's subtitle, no Vendedor column, and no filters

#### Scenario: Manager filters

- **WHEN** the manager picks "Bruno" in "Carteira" and "Revenda" in "Segmento"
- **THEN** the address carries `carteira=Bruno&segmento=Revenda`, the page asks the API with `vendedor=Bruno&segmento=Revenda`, and "Todas as carteiras" removes the portfolio

#### Scenario: Nobody at risk

- **WHEN** the API answers no customer to a seller
- **THEN** the page reads "Nenhum cliente em risco na sua carteira."

#### Scenario: Failure and retry

- **WHEN** the list request fails and the user chooses "Tentar novamente" after the API recovers
- **THEN** the page shows "Não foi possível carregar os clientes em risco." and then the list

### Requirement: Risk and calls on the customer profile

The customer profile SHALL replace the "Chega na Sprint 3" blocks with the card "Risco de perda" and the card "Ligações". The risk card SHALL show "Risco alto", "Risco médio", or "Risco baixo", the reason, "Última compra DD/MM/AAAA", "Faturamento 12 meses" in reais, and "Calculado em DD/MM/AAAA", or "Sem risco calculado para este cliente." when the API answers none. When the API answers the numbers of the calculation, the risk card SHALL also show "Pontuação" with two decimals, "Dias sem comprar" ("N dias", "1 dia"), "Intervalo médio de compra" ("a cada N dias", rounded, or "Menos de 2 datas de compra em 12 meses" without an interval), "Compras em 12 meses", and "Queda dos últimos 3 meses" as a whole percent or "Sem queda", with "R$ <last 3 months> contra R$ <3 months before> nos 3 meses anteriores"; without them, it SHALL show the rest of the card. The calls card SHALL list the calls newest first, each as "DD/MM/AAAA às HH:MM · <name> · <result>" with the note below when there is one, or "Nenhuma ligação registrada.", and SHALL offer "Registrar ligação" to `VENDEDOR` and `GERENTE` but not to `FINANCEIRO`. A card whose request fails SHALL say "Não foi possível carregar o risco." or "Não foi possível carregar as ligações." without hiding the rest of the profile.

#### Scenario: Profile with risk and calls

- **WHEN** a manager opens the profile of C0001 with risk Alto, reason "Sem comprar há 74 dias; costumava comprar a cada 28.", and two calls
- **THEN** the risk card shows "Risco alto", that reason, "Última compra 30/09/2026", "R$ 12.000,00", and "Calculado em 07/12/2026", and the calls card shows the two calls newest first with "Registrar ligação"

#### Scenario: Numbers of the calculation

- **WHEN** the risk of C0001 has score 2.6, 75 days without buying, an average interval of 30.5 days, 9 purchases, R$ 2.000,00 in the last 3 months against R$ 8.000,00 before, and a drop of 0.75
- **THEN** the card shows "Pontuação" "2,60", "Dias sem comprar" "75 dias", "Intervalo médio de compra" "a cada 31 dias", "Compras em 12 meses" "9", and "Queda dos últimos 3 meses" "75%" with "R$ 2.000,00 contra R$ 8.000,00 nos 3 meses anteriores"

#### Scenario: Single purchase and no drop

- **WHEN** the risk has no average interval, 1 purchase, 1 day without buying, and a drop of 0
- **THEN** the card shows "Menos de 2 datas de compra em 12 meses", "1 dia", and "Sem queda"

#### Scenario: API without the numbers

- **WHEN** the API answers the risk without `factors`
- **THEN** the card shows the band, the reason, the last purchase, the revenue, and the date of the calculation, and no "Pontuação"

#### Scenario: Every profile reads the detail

- **WHEN** a seller opens the profile of a customer of their portfolio, a manager any profile, and finance any profile
- **THEN** each sees the risk card with the numbers

#### Scenario: Profile without risk or calls

- **WHEN** the API answers no risk and no call
- **THEN** the cards read "Sem risco calculado para este cliente." and "Nenhuma ligação registrada."

#### Scenario: Finance reads without recording

- **WHEN** finance opens a profile
- **THEN** the calls card shows the history without "Registrar ligação"

#### Scenario: Phone and accessibility

- **WHEN** `/risco`, the dialog, and a profile are opened on a `390 px` wide viewport and scanned by an automated WCAG 2.1 A and AA audit
- **THEN** they have no horizontal overflow and zero accessibility violations
