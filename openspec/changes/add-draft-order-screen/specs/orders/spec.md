## Purpose

Lets a seller or a manager build a customer's order in the portal, with ERP products and list prices, whole quantities or meters converted to whole rolls, and the total compared with the available credit while the order is built.

## ADDED Requirements

### Requirement: Opening the draft order screen

`/pedidos/novo?cliente=<code>` SHALL open the customer's draft order for `VENDEDOR` and `GERENTE` through `POST /api/v1/orders`, creating it or resuming the open one, and SHALL show a link `"← <legal name>"` to `/clientes/<code>`, the heading `"Novo pedido · <legal name>"`, and `"Rascunho #<id> salvo automaticamente às HH:MM"` in America/Recife time. Without `cliente`, the screen SHALL show `"Escolha um cliente na tela Clientes para montar um pedido."` with a link to `/clientes` and call no API. When the API refuses, the screen SHALL show its message with a link back: `"Este registro é de outra carteira."` (`403`), `"Cliente não encontrado."` (`404`), or the reason the customer may not order (`409`). Any other failure SHALL show `"Não foi possível abrir o pedido."` with **Tentar novamente**. Other roles SHALL see the access-denied page.

#### Scenario: Seller opens a new order

- **WHEN** a seller opens `/pedidos/novo?cliente=C0004`
- **THEN** the screen asks the API to open the draft of `C0004` and shows "← Distribuidora Casa Forte EIRELI", "Novo pedido · Distribuidora Casa Forte EIRELI", and "Rascunho #1 salvo automaticamente às 10:15"

#### Scenario: Draft resumed

- **WHEN** the customer already has a draft with items and the seller or a manager opens the screen
- **THEN** the screen shows those items and their total

#### Scenario: No customer in the address

- **WHEN** a seller opens `/pedidos/novo`
- **THEN** the screen shows "Escolha um cliente na tela Clientes para montar um pedido." with a link to Clientes, and no draft is opened

#### Scenario: Customer who may not order

- **WHEN** the API answers `409` with "Cliente bloqueado no ERP. Novos pedidos ficam indisponíveis até o financeiro liberar o cadastro."
- **THEN** the screen shows that message and a link back to the customer, and no product search

#### Scenario: Customer of another portfolio

- **WHEN** the API answers `403`
- **THEN** the screen shows "Este registro é de outra carteira." with a link to Clientes

#### Scenario: Opening fails

- **WHEN** the API fails with a server error
- **THEN** the screen shows "Não foi possível abrir o pedido." and **Tentar novamente** asks again

#### Scenario: Finance cannot build orders

- **WHEN** a `FINANCEIRO` user opens `/pedidos/novo?cliente=C0004`
- **THEN** the portal shows the access-denied page

### Requirement: Product search

The screen SHALL have a labelled field with the placeholder `"Buscar produto por código ou descrição"` that searches `GET /api/v1/products` while the user types, from 2 characters on, waiting for a short pause so that each pause sends at most one request. Each result SHALL show the code, description, unit, and list price in reais. The screen SHALL show `"Nenhum produto encontrado."` when nothing matches, `"Mostrando 20 de N produtos. Refine a busca."` when more than 20 match, and `"Não foi possível buscar produtos."` when the search fails.

#### Scenario: Search while typing

- **WHEN** the seller types "cabo flex" and pauses
- **THEN** the screen asks `GET /api/v1/products?q=cabo flex` once and lists the matching products with code, description, unit, and list price in reais

#### Scenario: One character does not search

- **WHEN** the seller types "c"
- **THEN** no search is sent

#### Scenario: Nothing found

- **WHEN** the API returns no product for "zzz"
- **THEN** the screen shows "Nenhum produto encontrado."

#### Scenario: More than one page

- **WHEN** 45 products match
- **THEN** the screen lists 20 and shows "Mostrando 20 de 45 produtos. Refine a busca."

### Requirement: Adding products

Each search result SHALL offer a labelled quantity field (whole number, starting at 1) and an **Adicionar** button that adds that quantity through `POST /api/v1/orders/:id/items`. A result sold in rolls SHALL also offer a choice between rolls and meters; with meters, the screen SHALL send the meters and show the notice the API returns, as a status message in the warning (yellow) tone, for the seller to pass on to the customer. So that rolls and meters are never confused, the quantity field SHALL show its unit inside the box (`rolos` for rolls, `m` for meters, and the product's unit in lower case for other products), the meters field SHALL be highlighted in the warning tone, choosing meters SHALL fill the field with the meters of one roll of that product (and choosing rolls again SHALL fill it with 1), and while meters are typed the field SHALL be described by a preview of the conversion, `= <rolls> rolo(s) (<meters in rolls> m)`, computed with that product's meters per roll. A quantity that is not a whole number above zero SHALL not be sent and SHALL show `"Use número inteiro maior que zero."`. A refusal from the API SHALL be shown as an alert with its message. With 50 items, **Adicionar** SHALL stay available for products already in the order and the screen SHALL show `"O pedido já tem 50 itens, o máximo permitido."`.

#### Scenario: Add a product

- **WHEN** the seller types 10 for `P00047` and presses **Adicionar**
- **THEN** the screen sends `{ productCode: "P00047", quantity: 10 }` and the item appears in the order

#### Scenario: 350 m of cable

- **WHEN** the seller chooses meters for `P00002`, types 350, and presses **Adicionar**
- **THEN** the screen sends `{ productCode: "P00002", meters: 350 }`, the item shows 4 rolls, and the screen shows "350 m viram 4 rolos (400 m). Avise o cliente."

#### Scenario: Invalid quantity is not sent

- **WHEN** the seller types 0 or 2,5 and presses **Adicionar**
- **THEN** nothing is sent and the screen shows "Use número inteiro maior que zero."

#### Scenario: Refusal from the API

- **WHEN** the API answers `422` with "A quantidade de um item vai de 1 a 9.999."
- **THEN** the screen shows that message as an alert and the order does not change

#### Scenario: Products sold by unit have no meters choice

- **WHEN** the result is `P00047`, sold by unit
- **THEN** it offers no choice between rolls and meters, and its field shows "un"

#### Scenario: The unit is written inside the field

- **WHEN** the result is `P00002`, sold in rolls of 100 m
- **THEN** its field shows "rolos"; after choosing meters, it shows "m", is highlighted, and is filled with 100; after choosing rolls again, it is filled with 1

#### Scenario: Each roll product fills its own meters

- **WHEN** the seller chooses meters for `P00030`, sold in rolls of 5 m
- **THEN** the field is filled with 5

#### Scenario: Preview of the conversion while typing

- **WHEN** the seller types 350 meters for `P00002`, or 30 meters
- **THEN** the field is described by "= 4 rolos (400 m)", or "= 1 rolo (100 m)", before anything is sent

#### Scenario: The conversion notice stands out

- **WHEN** the API converts meters into rolls
- **THEN** the notice is shown in the warning tone

### Requirement: Order items

The screen SHALL show `"Itens do pedido (<n>/50)"` and a table with Código, Produto, Un, Preço de tabela, Qtd, Subtotal, and a remove action, in the order the items were added, or `"Nenhum item ainda. Busque um produto acima."` when empty. Each quantity SHALL be editable: a whole number from 1 to 9,999 SHALL be saved through `PATCH /api/v1/orders/:id/items/:productCode` when the field is left or Enter is pressed, and any other value SHALL show `"Use número inteiro maior que zero."` without saving. Each quantity field of the table SHALL show the line's unit inside the box (`rolos` for products sold in rolls, the product's unit in lower case otherwise). When saving a quantity is refused or fails, the field SHALL go back to the saved quantity, and typing the new value again SHALL send it again. Removing SHALL use `DELETE /api/v1/orders/:id/items/:productCode`. A product no longer active SHALL be marked `"Inativo no ERP"`.

#### Scenario: Items listed

- **WHEN** the draft has 4 rolls of `P00002` and 15 units of `P00047`
- **THEN** the table lists both with their unit, list price, quantity, and subtotal in reais, the quantity of `P00002` shows "rolos" and the quantity of `P00047` shows "un", and the heading reads "Itens do pedido (2/50)"

#### Scenario: Change a quantity

- **WHEN** the seller changes `P00047` to 12 and presses Enter
- **THEN** the screen sends `{ quantity: 12 }` for `P00047` and shows the new subtotal and total

#### Scenario: Invalid quantity in the table

- **WHEN** the seller changes a quantity to 0 and leaves the field
- **THEN** nothing is sent and the screen shows "Use número inteiro maior que zero."

#### Scenario: Saving a quantity fails

- **WHEN** the seller changes `P00047` from 15 to 12, presses Enter, and the API fails
- **THEN** the screen shows the failure as an alert, the field shows 15 again, and typing 12 and pressing Enter again sends `{ quantity: 12 }` again

#### Scenario: Remove an item

- **WHEN** the seller removes `P00002`
- **THEN** the screen asks the API to remove it and the item leaves the table

#### Scenario: Product deactivated after it was added

- **WHEN** the draft has a product that is no longer active
- **THEN** its line is marked "Inativo no ERP"

### Requirement: Live total and credit

The screen SHALL show the available credit, the order total, and the available after the order in reais, from the latest draft returned by the API, after every change. When the order passes the available credit, the available after the order SHALL be shown as a danger value with `"Passa do limite em R$ <value>."`. The screen SHALL read `"Total e limite recalculados a cada mudança."`.

#### Scenario: Total within the credit

- **WHEN** the draft total is 138950 cents and the available credit is 22257568 cents
- **THEN** the screen shows "R$ 1.389,50" as the total, "R$ 222.575,68" available, and "R$ 221.186,18" after the order

#### Scenario: Order above the credit

- **WHEN** the available after the order is -98000 cents
- **THEN** the screen shows "-R$ 980,00" after the order and "Passa do limite em R$ 980,00."

#### Scenario: Recalculated after a change

- **WHEN** the seller adds a product
- **THEN** the total and the available after the order show the values of the draft returned for that change

### Requirement: Saved automatically

Every change SHALL be saved by the API at once; the screen SHALL show `"Salvando..."` while a change is being saved and then the new time of the last save. **Salvar rascunho e sair** SHALL go to the customer profile once every change being saved is saved; if that change fails, the screen SHALL stay open and show the failure. Leaving and opening the screen again SHALL show the same draft.

#### Scenario: Time of the last save updated

- **WHEN** the seller adds an item and the API returns the draft saved at 10:20 (America/Recife)
- **THEN** the screen reads "Rascunho #1 salvo automaticamente às 10:20"

#### Scenario: Leave and come back

- **WHEN** the seller presses **Salvar rascunho e sair** and later opens the order of the same customer again
- **THEN** the portal shows the customer profile, and then the screen shows the same items

#### Scenario: Leaving while a change fails

- **WHEN** the seller changes a quantity, presses **Salvar rascunho e sair** at once, and saving that quantity fails
- **THEN** the screen stays open and shows the failure as an alert

### Requirement: Accessible order screen

The order screen SHALL have no automated accessibility violations at desktop width and at `390 px`, without horizontal scroll of the page; every field SHALL be labelled and the items table SHALL have a caption. While a change is being saved, the quantity fields and the **Adicionar** and **Remover** buttons SHALL keep the keyboard focus (marked as unavailable, not disabled) and SHALL send nothing, and the keyboard focus SHALL stay on a quantity field of the table after its new quantity is saved.

#### Scenario: Automated accessibility scan

- **WHEN** an automated accessibility scan runs on `/pedidos/novo?cliente=C0004` with items and search results, at desktop width and at `390 px`
- **THEN** it reports no violations and the page does not scroll sideways

#### Scenario: Focus stays on a saved quantity

- **WHEN** the seller changes the quantity of `P00047` to 12 and presses Enter
- **THEN** after the draft is saved, the keyboard focus is still on that quantity field

#### Scenario: Nothing is sent twice while saving

- **WHEN** the seller presses **Adicionar** and presses it again while the change is being saved
- **THEN** the button keeps the focus, is marked as unavailable, and only one change is sent
