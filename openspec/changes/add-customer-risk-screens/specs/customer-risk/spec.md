## ADDED Requirements

### Requirement: Risk list

`/risco` SHALL show "Clientes em risco" to `GERENTE` and `VENDEDOR`, with the subtitle "Clientes com risco alto e médio de deixar de comprar, de todas as carteiras." for the manager and "Clientes da sua carteira com risco de deixar de comprar." for the seller. The page SHALL list the customers the API answers, in its order, in a table with the columns Cliente (legal name linking to the profile, and the code), Vendedor (manager only), Faixa ("Alto" or "Médio"), Motivo, Última compra (`DD/MM/AAAA`), Faturamento 12 meses (reais), Última ligação, and an action "Registrar ligação" on each row. The last call SHALL read "DD/MM/AAAA às HH:MM · <name> · <result>" in America/Recife, or "Nenhuma". For the manager, the filters "Carteira" ("Todas as carteiras" and each portfolio the API answers) and "Segmento" ("Todos os segmentos" and each segment) SHALL ask the API again and be kept in the address (`carteira`, `segmento`). When the list is empty, the page SHALL read "Nenhum cliente em risco na sua carteira." for the seller and "Nenhum cliente em risco." for the manager. While loading, it SHALL show "Carregando clientes em risco..."; on failure, "Não foi possível carregar os clientes em risco." with "Tentar novamente".

#### Scenario: Manager sees every portfolio

- **WHEN** a manager opens `/risco` and the API answers Elétrica Fictícia Um (C0001, Ana Lúcia, Alto, last purchase 2026-09-30, R$ 12.000,00, last call on 2026-12-10 at 12:00 UTC by Fernanda Cavalcanti, talked) and Comercial Fictícia Dois (C0002, Bruno, Médio, no call)
- **THEN** the table shows both rows in that order with those values, the first last call reads "10/12/2026 às 09:00 · Fernanda Cavalcanti · Conversou com o cliente", the second "Nenhuma", and the name links to `/clientes/C0001`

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

### Requirement: Date of the calculation and validation

`/risco` SHALL show "Calculado em DD/MM/AAAA às HH:MM e recalculado toda semana." with the date of the calculation in America/Recife, or "O risco ainda não foi calculado." when there is none. When the API answers a validation, the page SHALL explain it: "Validado no histórico: dos N clientes que pararam de comprar depois de DD/MM/AAAA, o modelo apontou X (Y com 30 dias ou mais de antecedência); a regra “mais de 60 dias sem comprar” apontou Z. Alarmes falsos: A do modelo e B da regra, entre E clientes avaliados." When fewer than 10 customers stopped buying, it SHALL add "Poucos clientes pararam de comprar no período: o resultado ainda não é conclusivo." When the lead-time or simple-rule numbers are absent (a calculation before S3-10), the sentence SHALL leave out those parts.

#### Scenario: Validation with few cases

- **WHEN** the API answers the calculation of 2026-12-07T09:05:00Z with the cut-off 2026-07-02, 106 evaluated, 2 stopped, 2 flagged, 2 with lead time, 26 false alarms, and the simple rule with 0 flagged and 2 false alarms
- **THEN** the page reads "Calculado em 07/12/2026 às 06:05 e recalculado toda semana.", "Validado no histórico: dos 2 clientes que pararam de comprar depois de 02/07/2026, o modelo apontou 2 (2 com 30 dias ou mais de antecedência); a regra “mais de 60 dias sem comprar” apontou 0. Alarmes falsos: 26 do modelo e 2 da regra, entre 106 clientes avaliados." and the sentence about few cases

#### Scenario: No calculation yet

- **WHEN** the API answers no calculation
- **THEN** the page reads "O risco ainda não foi calculado." and no validation

### Requirement: Recording a call

"Registrar ligação" SHALL open a dialog titled "Registrar ligação" naming the customer, with the required choice "Resultado da ligação" ("Conversou com o cliente", "Não atendeu", "Pediu retorno"), the field "Observação (opcional)" of at most 500 characters, and the buttons "Registrar" and "Cancelar". "Registrar" SHALL stay disabled until a result is chosen. On success, the dialog SHALL close, the page SHALL say "Ligação registrada.", and the list and the profile SHALL show the new call. On failure, the dialog SHALL stay open with what was typed and say "Não foi possível registrar a ligação. Tente novamente.". "Cancelar" SHALL close it without sending anything.

#### Scenario: Seller records a call from the list

- **WHEN** a seller chooses "Registrar ligação" on C0001, picks "Não atendeu", types "Ligar de novo amanhã", and chooses "Registrar"
- **THEN** the page sends `{ "result": "NAO_ATENDEU", "note": "Ligar de novo amanhã" }` to `POST /api/v1/customers/C0001/calls`, the dialog closes, "Ligação registrada." appears, and the row shows the new last call

#### Scenario: No result chosen

- **WHEN** the dialog opens
- **THEN** "Registrar" is disabled

#### Scenario: Failure keeps the dialog

- **WHEN** the API refuses the call
- **THEN** the dialog stays open with the chosen result and the note, and reads "Não foi possível registrar a ligação. Tente novamente."

### Requirement: Risk and calls on the customer profile

The customer profile SHALL replace the "Chega na Sprint 3" blocks with the card "Risco de perda" and the card "Ligações". The risk card SHALL show "Risco alto", "Risco médio", or "Risco baixo", the reason, "Última compra DD/MM/AAAA", "Faturamento 12 meses" in reais, and "Calculado em DD/MM/AAAA", or "Sem risco calculado para este cliente." when the API answers none. The calls card SHALL list the calls newest first, each as "DD/MM/AAAA às HH:MM · <name> · <result>" with the note below when there is one, or "Nenhuma ligação registrada.", and SHALL offer "Registrar ligação" to `VENDEDOR` and `GERENTE` but not to `FINANCEIRO`. A card whose request fails SHALL say "Não foi possível carregar o risco." or "Não foi possível carregar as ligações." without hiding the rest of the profile.

#### Scenario: Profile with risk and calls

- **WHEN** a manager opens the profile of C0001 with risk Alto, reason "Sem comprar há 74 dias; costumava comprar a cada 28.", and two calls
- **THEN** the risk card shows "Risco alto", that reason, "Última compra 30/09/2026", "R$ 12.000,00", and "Calculado em 07/12/2026", and the calls card shows the two calls newest first with "Registrar ligação"

#### Scenario: Profile without risk or calls

- **WHEN** the API answers no risk and no call
- **THEN** the cards read "Sem risco calculado para este cliente." and "Nenhuma ligação registrada."

#### Scenario: Finance reads without recording

- **WHEN** finance opens a profile
- **THEN** the calls card shows the history without "Registrar ligação"

#### Scenario: Phone and accessibility

- **WHEN** `/risco`, the dialog, and a profile are opened on a `390 px` wide viewport and scanned by an automated WCAG 2.1 A and AA audit
- **THEN** they have no horizontal overflow and zero accessibility violations
