## Context

`DraftOrderPage` has `ProductSearch`: a debounced text field that searches `GET /api/v1/products` from 2 characters on and lists `ProductResults`, where each product has its own add form (quantity, rolls or meters with the preview) that calls the draft's add change. Adding a product already in the order sums on its line in `pta-api` (S2-08). `ProductResults` ends with "Mostrando 20 de N produtos. Refine a busca." when more match. The shared `Pagination` shows "Página N de M" with Anterior and Próxima. The PRD lists seven categories.

## Goals / Non-Goals

**Goals:** browse the catalog by category and search, and add from it with the same flow.

**Non-Goals:** changes to the add flow, the plain search, or `src/shared/ui` (S3-17 restyles it the same day).

## Decisions

1. **Inside the card, toggled by "Ver catálogo" / "Fechar catálogo"** (decided with the task owner). The button has `aria-expanded` and `aria-controls`. While the catalog is open it replaces the plain results, so one list shows at a time.
2. **Category buttons with counts** (decided with the task owner): "Todas (N)", where N is the sum of the counts, then one button per category in the API's order, e.g. "Cabos (12)", as a labelled group of toggle buttons (`aria-pressed`). Seven categories wrap on a phone.
3. **The same search field filters the catalog** while it is open, from the first character, with the same pause. Changing the category or the text goes back to page 1.
4. **The list reuses `ProductResults`**, so "Adicionar" is the same component, with a `paged` option that hides the "Refine a busca" note and a list name "Produtos do catálogo". The shared `Pagination` labelled "Páginas do catálogo" pages it, 20 per page.
5. **Queries** in `orders`: `["orders", "categories"]` and `["orders", "catalog", q, category, page]`, read only while the catalog is open.
6. **States:** "Carregando o catálogo..."; "Nenhum produto encontrado." for an empty page; "Não foi possível carregar o catálogo." with "Tentar novamente" when the categories or the page fail.

## Risks / Trade-offs

- [The web reaches the test environment before the API PR] → the categories request fails and the catalog shows its failure; the plain search still works. Merge the API first.
- [More categories than the PRD's seven] → the buttons wrap; a select would fit better past a dozen, which the manual check confirms against the real catalog.
