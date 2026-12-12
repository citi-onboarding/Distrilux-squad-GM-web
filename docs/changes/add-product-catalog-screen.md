---
change_id: add-product-catalog-screen
date: 2026-12-11
status: in-progress
owners: [Tiago Dias Lins]
tags: [orders, products]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-product-catalog-screen/
---

# Product catalog on Novo pedido (S3-19, web)

## Objective

At the client meeting of 2026-12-11 (about 52 minutes in), Henrique said a seller found a product on Novo pedido only by typing its code or name, so a new seller did not know what the company sells (S3-19, F20). The order screen now has a catalog to browse by category and search, adding with the same flow as the search.

## Change made

- `src/features/orders/api/`:
  - `productCategoriesSchema`;
  - `fetchCatalogPage` (text, category, and page; empty text is no filter) and `fetchProductCategories`;
  - `useCatalogPageQuery` (key `["orders", "catalog", q, category, page]`) and `useProductCategoriesQuery` (key `["orders", "categories"]`).
- `components/product-catalog.tsx` (new):
  - the group "Categorias", with "Todas (N)" and one toggle button per category with its count (`aria-pressed`);
  - the page of products through `ProductResults`, and the shared `Pagination` "Páginas do catálogo";
  - "Carregando o catálogo...", and "Não foi possível carregar o catálogo." with "Tentar novamente", which asks the categories and the page again;
  - a new text or category goes back to page 1.
- `components/product-results.tsx`: `label` (the catalog's list is "Produtos do catálogo") and `paged`, which hides the "Refine a busca" note. "Adicionar", rolls or meters, and the preview are unchanged.
- `src/app/routes/draft-order-page.tsx`:
  - "Ver catálogo" / "Fechar catálogo" next to the search (`aria-expanded`, and `aria-controls` while the catalog is open);
  - while the catalog is open, the same search field feeds it, from the first character, and the plain results are not shown.
- Tests:
  - `src/app/testing/order-fixtures.ts`: the fake API answers the categories and filters the products by category and page;
  - `src/app/product-catalog.test.tsx` (new);
  - `e2e/product-catalog.spec.ts` (new).

## Resulting behavior

- **Opening:** on Novo pedido, "Ver catálogo" opens the active products without typing, 20 per page with code, description, unit, and price, with "Todas (N)" and one button per category with its count.
- **Filters:** category and search work together, and changing either goes back to page 1.
- **Adicionar:** it is the search's, so meters become whole rolls with the notice, and a product already in the order sums on its line (the API does it).
- **Closing:** "Fechar catálogo" goes back to the plain search, unchanged.

## Impact

- **API contract:** reads `GET /api/v1/products/categories` and `GET /api/v1/products?category=` (`pta-api` `add-product-catalog-categories`), validated with Zod. **Merge and deploy the API first.** Without it, the categories request fails and the catalog shows its failure, while the plain search keeps working.
- **Security:** active products only, as the search; no new data.
- **Shared code:** nothing in `src/shared` changed (S3-17 restyles it the same day).
- **Specification:** new `order-product-catalog`. The `orders` capability of `add-draft-order-screen` is not modified, so there is no archive-order dependency.

## Validations executed

Run on `feat/s3-19-product-catalog-web` (cut from `develop` at `5153915`) on 2026-12-11:

- OpenSpec: `openspec validate add-product-catalog-screen --strict` → valid (`3616e80`).
- Red (`bfa614e`): the 9 catalog tests failed (no "Ver catálogo"). The order screen tests kept passing with the extended fake API.
- Green (`ba8d022`): `Test Files 5 passed (5)`, `Tests 80 passed (80)` (catalog, order screen, orders feature); lint clean.
- Refactor (`314fec5`): the catalog queries lost an always-true `enabled`, since only the open catalog mounts them; `Tests 35 passed (35)`.
- Playwright + axe (`8aa8ad3`): the catalog by keyboard (open, Cabos, Todas, Próxima) with the PRD's seven categories and 60 fictional products, at 1280 px and 390 px, no horizontal overflow → `2 passed`.
- Reverse proofs (11): the catalog never opens or does not close, plain results under the catalog, the page kept when the filters change, the category not sent, the wrong button pressed, "Todas" counting categories, a category without its count, the list without its name, retry not asking the categories, "Refine a busca" in the paged catalog. The first run caught 9 of 11: the plain results and the refine note escaped. The tests were tightened (`396d4b3`) → `11/11 caught`.
- `pnpm format:check` → All matched files use Prettier code style!
- `pnpm verify` → `Test Files 72 passed (72)`, `Tests 795 passed (795)`, OpenSpec `Totals: 21 passed, 0 failed (21 items)`.
- `pnpm test:coverage` → 95.81% statements, 88.4% branches, 97.59% functions, 96.44% lines.
- `pnpm build` → built; `pnpm test:e2e` → `52 passed`.
- Manual check in the browser on 2026-12-11, against `pta-api` `feat/s3-19-product-catalog-api` in Docker. The local database had no synchronized products, so a fictional catalog was loaded (`seed-s3-19-local.sql`: 28 active products in the PRD's seven categories plus one inactive) on a fictional customer, and removed afterwards. The seller Patrícia Lins checked:
  - the catalog opened without typing, with "Todas (28)" and the seven counts, without the inactive product, on two pages;
  - Cabos alone, and Cabos with "2,5";
  - the next page;
  - 350 m added from the catalog became 4 rolls with the notice, and the same cable added again summed on its line;
  - closing went back to the plain search.

  All confirmed by the task owner.

## Related artifacts

- Proposal: [`openspec/changes/add-product-catalog-screen/proposal.md`](../../openspec/changes/add-product-catalog-screen/proposal.md)
- Specification: [`order-product-catalog`](../../openspec/changes/add-product-catalog-screen/specs/order-product-catalog/spec.md)
- Design: [`design.md`](../../openspec/changes/add-product-catalog-screen/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/add-product-catalog-screen/tasks.md)
- Order screen: [`add-draft-order-screen.md`](add-draft-order-screen.md) (S2-08)
- API: `pta-api` change `add-product-catalog-categories` (S3-19)
- ADR: [ADR-0001](../adr/0001-design-system.md). No new ADR: a local change to one feature.

## Usage

Novo pedido (`/pedidos/novo?cliente=<code>`) → "Ver catálogo".

## Implementation notes

- **Number of categories:** the real ERP count was not confirmed, because no local or reachable database had synchronized products. The PRD lists seven, so buttons fit. If the real catalog has many more, a select would fit better.
- Decided with the task owner: the catalog opens inside the card, and categories are buttons with counts.
