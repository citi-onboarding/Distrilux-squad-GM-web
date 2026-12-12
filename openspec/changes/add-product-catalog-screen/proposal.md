## Why

At the client meeting of 2026-12-11 (about 52 minutes in), Henrique said a seller finds a product on Novo pedido only by typing its code or name, so a new seller does not know what the company sells (S3-19, F20). `pta-api` now filters the products by category and lists the categories with their counts (`add-product-catalog-categories`, branch `feat/s3-19-product-catalog-api`).

## What Changes

- Novo pedido gets "Ver catálogo" next to the product search. It opens, inside the "Adicionar produto" card and without typing anything, a paged list of the active products with code, description, unit, and price.
- The catalog has one button per category with its count, plus "Todas", and the same search field filters it too.
- Each product offers the same "Adicionar" as the search: rolls or meters, the conversion preview, and adding to the existing line when the product is already in the order.
- "Fechar catálogo" goes back to the plain search.

Out of scope / non-goals:

- The category on each product row.
- The mobile app.

## Capabilities

### New Capabilities

- `order-product-catalog`: the catalog on Novo pedido.

### Modified Capabilities

None. The product search and the adding flow (`orders`, from `add-draft-order-screen`) keep their behavior.

## Impact

- **Users:** a new seller can browse what the company sells while building an order.
- **Code:** `orders` feature: the catalog calls, schemas, queries, and a catalog component; `ProductResults` can hide the "Refine a busca" note. The draft order page composes it. Nothing in `src/shared`.
- **API contract:** reads `GET /api/v1/products/categories` and `GET /api/v1/products?category=`, both validated with Zod. This web needs the API PR deployed: without it the categories request fails and the catalog says so.
- **Security:** no new data; the catalog shows active products only, as the search does.
