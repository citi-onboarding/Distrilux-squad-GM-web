import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { customersQueryOptions } from "@/features/customers/api/customers-queries";
import type { ChosenProduct } from "@/features/document-triage/lib/draft-review";
import type { TriageCustomer } from "@/features/document-triage/api/document-triage-schemas";
import { useProductSearchQuery } from "@/features/orders/api/orders-queries";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

import { useApiClient } from "../api-client";

function SearchForm({
  label,
  onSearch,
}: {
  label: string;
  onSearch: (text: string) => void;
}) {
  const [text, setText] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch(text.trim());
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <TextField type="search" label={label} value={text} onChange={setText} />
      <Button type="submit" variant="secondary">
        Buscar
      </Button>
    </form>
  );
}

/** The customer search of Clientes: the API answers only the user's portfolio. */
export function TriageCustomerSearch({
  onChoose,
}: {
  onChoose: (customer: TriageCustomer) => void;
}) {
  const apiClient = useApiClient();
  const [busca, setBusca] = useState("");
  const query = useQuery({
    ...customersQueryOptions(apiClient, { busca, pagina: 1 }),
    enabled: busca !== "",
  });
  return (
    <div className="flex flex-col gap-2">
      <SearchForm label="Buscar cliente" onSearch={setBusca} />
      {query.isError ? (
        <p className="text-danger m-0">Não foi possível buscar clientes.</p>
      ) : null}
      {query.data?.customers.length === 0 ? (
        <p className="text-ink-muted m-0">Nenhum cliente encontrado.</p>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {query.data?.customers.map((customer) => (
          <li key={customer.code}>
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Escolher ${customer.legalName}`}
              onClick={() =>
                onChoose({
                  code: customer.code,
                  legalName: customer.legalName,
                  cnpj: customer.cnpj,
                  city: customer.city,
                  state: customer.state,
                  sellerName: customer.sellerName,
                })
              }
            >
              {customer.legalName} ({customer.code})
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The product search of the draft screen: active products only. */
export function TriageProductSearch({
  onChoose,
}: {
  onChoose: (product: ChosenProduct) => void;
}) {
  const apiClient = useApiClient();
  const [q, setQ] = useState("");
  const query = useProductSearchQuery(apiClient, q);
  return (
    <div className="flex flex-col gap-2">
      <SearchForm label="Buscar produto" onSearch={setQ} />
      {query.isError ? (
        <p className="text-danger m-0">Não foi possível buscar produtos.</p>
      ) : null}
      {query.data?.products.length === 0 ? (
        <p className="text-ink-muted m-0">Nenhum produto encontrado.</p>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {query.data?.products.map((product) => (
          <li key={product.code}>
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Escolher ${product.code} · ${product.description}`}
              onClick={() =>
                onChoose({
                  code: product.code,
                  description: product.description,
                  unit: product.unit,
                })
              }
            >
              {product.code} · {product.description} ({product.unit})
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
