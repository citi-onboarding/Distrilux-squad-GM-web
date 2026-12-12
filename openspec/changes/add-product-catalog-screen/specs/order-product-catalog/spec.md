## ADDED Requirements

### Requirement: Product catalog on the order screen

The Novo pedido screen SHALL offer "Ver catálogo" next to the product search. Pressing it SHALL open, inside the "Adicionar produto" card and without typing anything, the catalog of active products from `GET /api/v1/products`, 20 per page, each with code, description, unit, and list price in reais, and SHALL turn into "Fechar catálogo", which goes back to the plain search. The catalog SHALL show the buttons "Todas (N)", N being the sum of the counts, and one per category the API lists, with its count, e.g. "Cabos (12)", the pressed one marked as such; choosing a category SHALL ask `GET /api/v1/products?category=<name>`. While the catalog is open, the search field SHALL filter it too, from the first character, together with the category. Changing the category or the text SHALL go back to page 1. The pages SHALL be navigated with "Anterior" and "Próxima" under "Página N de M". Each product SHALL offer the same quantity field, rolls or meters choice, conversion preview, and "Adicionar" as the search results, so adding a product already in the order sums on its line. While loading, the catalog SHALL say "Carregando o catálogo..."; an empty page SHALL say "Nenhum produto encontrado."; a failure SHALL say "Não foi possível carregar o catálogo." with "Tentar novamente".

#### Scenario: Open the catalog without typing

- **WHEN** a seller presses "Ver catálogo" with the search empty
- **THEN** the screen asks `GET /api/v1/products?page=1` and `GET /api/v1/products/categories`, lists the products with code, description, unit, and price, shows "Todas (6)", "Cabos (3)", "Iluminação (1)", and "Tomadas e interruptores (2)" with "Todas" pressed, and the button reads "Fechar catálogo"

#### Scenario: Browse one category

- **WHEN** the seller presses "Cabos (3)"
- **THEN** the screen asks `category=Cabos`, "Cabos (3)" is pressed, and only the cables are listed

#### Scenario: Category and search together

- **WHEN** with Cabos pressed the seller types "2,5"
- **THEN** the screen asks `category=Cabos&q=2,5` once after the pause, from page 1

#### Scenario: Pages

- **WHEN** 45 products are listed and the seller presses "Próxima" twice
- **THEN** the screen shows "Página 3 de 3" and asks `page=3`; choosing another category goes back to page 1

#### Scenario: Add from the catalog with the same rule

- **WHEN** the seller chooses meters for a cable of 100 m rolls in the catalog, types 350, and presses "Adicionar"
- **THEN** the screen sends `{ productCode, meters: 350 }` as the search does and shows the conversion notice

#### Scenario: Add a product already in the order

- **WHEN** the seller adds from the catalog a product already in the order
- **THEN** the screen sends the add and shows the line with the summed quantity the API answers

#### Scenario: Close the catalog

- **WHEN** the seller presses "Fechar catálogo"
- **THEN** the catalog closes and the plain search behaves as before

#### Scenario: Empty page and failure

- **WHEN** a page has no product, or the catalog request fails and the seller presses "Tentar novamente" after the API recovers
- **THEN** the screen says "Nenhum produto encontrado.", or first "Não foi possível carregar o catálogo." and then the products

#### Scenario: Phone, keyboard, and accessibility

- **WHEN** the catalog is opened on a `390 px` wide viewport, used by keyboard, and scanned by an automated WCAG 2.1 A and AA audit
- **THEN** it has no horizontal overflow, every button and field is reachable by Tab, and there are zero accessibility violations
