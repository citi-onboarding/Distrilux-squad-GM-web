import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Button } from "@/shared/ui/button";
import { Pagination } from "@/shared/ui/pagination";

import type { AddItemBody } from "../api/orders-api";
import {
  useCatalogPageQuery,
  useProductCategoriesQuery,
} from "../api/orders-queries";
import { ProductResults } from "./product-results";

export type ProductCatalogProps = {
  id: string;
  client: ApiClient;
  /** The search text after its pause; empty lists every product. */
  q: string;
  busy: boolean;
  onAdd: (body: AddItemBody) => void;
};

/**
 * The catalog of active products on Novo pedido (S3-19): one button per
 * category with its count, the same search, pages of 20, and the same
 * "Adicionar" as the search results.
 */
export function ProductCatalog({
  id,
  client,
  q,
  busy,
  onAdd,
}: ProductCatalogProps) {
  const [category, setCategory] = useState<string | null>(null);
  // A new text or category starts again at page 1.
  const filters = `${q}\n${category ?? ""}`;
  const [paging, setPaging] = useState({ filters, page: 1 });
  const page = paging.filters === filters ? paging.page : 1;

  const categoriesQuery = useProductCategoriesQuery(client, true);
  const pageQuery = useCatalogPageQuery(client, { q, category, page }, true);

  let content;
  if (categoriesQuery.isError || pageQuery.isError) {
    content = (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-danger m-0 text-sm">
          Não foi possível carregar o catálogo.
        </p>
        <Button
          size="sm"
          onClick={() => {
            void categoriesQuery.refetch();
            void pageQuery.refetch();
          }}
        >
          Tentar novamente
        </Button>
      </div>
    );
  } else if (
    categoriesQuery.data === undefined ||
    pageQuery.data === undefined
  ) {
    content = (
      <p className="text-ink-muted m-0 text-sm">Carregando o catálogo...</p>
    );
  } else {
    const categories = categoriesQuery.data;
    const { products, total, pageSize } = pageQuery.data;
    const all = categories.reduce((sum, entry) => sum + entry.products, 0);
    const choices = [
      { name: null, label: `Todas (${String(all)})` },
      ...categories.map((entry) => ({
        name: entry.name,
        label: `${entry.name} (${String(entry.products)})`,
      })),
    ];
    content = (
      <>
        <div
          role="group"
          aria-label="Categorias"
          className="flex flex-wrap gap-2"
        >
          {choices.map((choice) => (
            <Button
              key={choice.label}
              size="sm"
              variant={choice.name === category ? "primary" : "secondary"}
              aria-pressed={choice.name === category}
              onClick={() => setCategory(choice.name)}
            >
              {choice.label}
            </Button>
          ))}
        </div>
        <ProductResults
          products={products}
          total={total}
          busy={busy}
          onAdd={onAdd}
          label="Produtos do catálogo"
          paged
        />
        <Pagination
          label="Páginas do catálogo"
          page={page}
          totalPages={Math.ceil(total / pageSize)}
          onPageChange={(next) => setPaging({ filters, page: next })}
        />
      </>
    );
  }

  return (
    <section id={id} aria-label="Catálogo de produtos" className="grid gap-3">
      {content}
    </section>
  );
}
