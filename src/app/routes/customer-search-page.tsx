import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import { CUSTOMER_SEARCH_MAX_LENGTH } from "@/features/customers/api/customers-api";
import { useCustomersQuery } from "@/features/customers/api/customers-queries";
import { CustomerCards } from "@/features/customers/components/customer-cards";
import { CustomerLoadProblem } from "@/features/customers/components/customer-load-problem";
import { useErpSyncStatusQuery } from "@/features/erp-sync/api/erp-sync-queries";
import { StaleDataWarning } from "@/features/erp-sync/components/stale-data-warning";
import { Button } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/page-header";
import { Pagination } from "@/shared/ui/pagination";
import { TextField } from "@/shared/ui/text-field";

import { useApiClient } from "../api-client";
import { PORTAL_SECTION_ERP_RESOURCES } from "../portal-sections";

const SEARCH_PARAM = "busca";
const PAGE_PARAM = "pagina";

// An address edited by hand may carry more than the API accepts.
function readSearch(value: string | null): string {
  return (value ?? "").trim().slice(0, CUSTOMER_SEARCH_MAX_LENGTH).trim();
}

function readPage(value: string | null): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

function SearchForm({
  initialText,
  onSearch,
}: {
  initialText: string;
  onSearch: (text: string) => void;
}) {
  const [text, setText] = useState(initialText);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(text.trim());
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
    >
      <div className="min-w-0 flex-1">
        <TextField
          label="Buscar clientes"
          type="search"
          value={text}
          onChange={setText}
          placeholder="Buscar por nome, código ou CNPJ (com ou sem pontuação)"
          autoComplete="off"
          maxLength={CUSTOMER_SEARCH_MAX_LENGTH}
        />
      </div>
      <Button type="submit" variant="primary">
        Buscar
      </Button>
    </form>
  );
}

export function CustomerSearchPage({
  user,
  listSearch,
}: {
  user: AuthenticatedUser;
  /** Set when the list sits behind the profile sheet, at another address. */
  listSearch?: string;
}) {
  const apiClient = useApiClient();
  const [addressParams, setSearchParams] = useSearchParams();
  const searchParams =
    listSearch === undefined ? addressParams : new URLSearchParams(listSearch);
  const busca = readSearch(searchParams.get(SEARCH_PARAM));
  const pagina = readPage(searchParams.get(PAGE_PARAM));
  const statusQuery = useErpSyncStatusQuery(apiClient);
  const customersQuery = useCustomersQuery(apiClient, { busca, pagina });
  const isSeller = user.papel === "VENDEDOR";

  function goTo(nextBusca: string, nextPagina: number) {
    const next = new URLSearchParams();
    if (nextBusca !== "") next.set(SEARCH_PARAM, nextBusca);
    if (nextPagina > 1) next.set(PAGE_PARAM, String(nextPagina));
    setSearchParams(next);
  }

  const data = customersQuery.data;
  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StaleDataWarning
        status={statusQuery.data}
        resources={PORTAL_SECTION_ERP_RESOURCES.clientes}
      />
      <PageHeader
        title="Clientes"
        subtitle={
          isSeller
            ? "Mostrando só a sua carteira."
            : "Clientes de todas as carteiras."
        }
      />
      {/* A new search in the address (back, a link) starts a fresh field. */}
      <SearchForm
        key={busca}
        initialText={busca}
        onSearch={(text) => goTo(text, 1)}
      />

      {customersQuery.isError ? (
        <CustomerLoadProblem
          message="Não foi possível carregar os clientes."
          retry={() => void customersQuery.refetch()}
        />
      ) : (
        <CustomerCards
          customers={data?.customers ?? []}
          total={data?.total ?? 0}
          showSeller={!isSeller}
          searching={busca !== ""}
          loading={customersQuery.isPending}
          restoreFocus={listSearch === undefined}
          listSearch={
            searchParams.size > 0 ? `?${searchParams.toString()}` : ""
          }
        />
      )}

      {data ? (
        <Pagination
          label="Páginas de clientes"
          page={pagina}
          totalPages={totalPages}
          onPageChange={(next) => goTo(busca, next)}
        />
      ) : null}
    </div>
  );
}
