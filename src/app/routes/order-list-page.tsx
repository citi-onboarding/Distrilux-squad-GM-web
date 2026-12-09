import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import type { OrderListFilters } from "@/features/orders/api/orders-api";
import { useOrdersQuery } from "@/features/orders/api/orders-queries";
import { OrderListTable } from "@/features/orders/components/order-list-table";
import { orderPath } from "@/features/orders/lib/order-paths";
import {
  isOrderStatus,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
} from "@/features/orders/lib/order-status";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Pagination } from "@/shared/ui/pagination";
import { SelectField } from "@/shared/ui/select-field";
import { TextField } from "@/shared/ui/text-field";

import { useApiClient } from "../api-client";

/** The API limit of `q` and `vendedor`. */
const FILTER_MAX_LENGTH = 100;
const TYPING_PAUSE_MS = 300;

const STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  ...ORDER_STATUSES.map((status) => ({
    value: status,
    label: ORDER_STATUS_LABELS[status].label,
  })),
];

// An address edited by hand may carry more than the API accepts.
function readText(value: string | null): string {
  return (value ?? "").trim().slice(0, FILTER_MAX_LENGTH).trim();
}

function readPage(value: string | null): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

function readFilters(params: URLSearchParams): OrderListFilters {
  const status = params.get("status");
  return {
    busca: readText(params.get("busca")),
    status: isOrderStatus(status) ? status : null,
    vendedor: readText(params.get("vendedor")),
    pagina: readPage(params.get("pagina")),
  };
}

function filtersToParams(filters: OrderListFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.busca !== "") params.set("busca", filters.busca);
  if (filters.status !== null) params.set("status", filters.status);
  if (filters.vendedor !== "") params.set("vendedor", filters.vendedor);
  if (filters.pagina > 1) params.set("pagina", String(filters.pagina));
  return params;
}

/** The customer filter asks the API after a short pause in typing. */
function CustomerFilter({
  busca,
  onChange,
}: {
  busca: string;
  onChange: (busca: string) => void;
}) {
  const [text, setText] = useState(busca);
  const sent = useRef(busca);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // A filter changed from outside (back, a link) replaces the text typed.
  useEffect(() => {
    if (busca !== sent.current) {
      sent.current = busca;
      setText(busca);
    }
  }, [busca]);

  useEffect(() => {
    const typed = text.trim();
    if (typed === sent.current) return;
    const timer = setTimeout(() => {
      sent.current = typed;
      onChangeRef.current(typed);
    }, TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <TextField
      label="Filtrar por cliente"
      type="search"
      value={text}
      onChange={setText}
      placeholder="Filtrar por cliente"
      autoComplete="off"
      maxLength={FILTER_MAX_LENGTH}
    />
  );
}

export function OrderListPage({ user }: { user: AuthenticatedUser }) {
  const apiClient = useApiClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const ordersQuery = useOrdersQuery(apiClient, filters);
  const isSeller = user.papel === "VENDEDOR";

  // A changed filter returns to the first page.
  function changeFilters(change: Partial<OrderListFilters>) {
    setSearchParams(filtersToParams({ ...filters, pagina: 1, ...change }));
  }

  const data = ordersQuery.data;
  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1;
  const sellers = [
    ...new Set([
      ...(data?.orders.map((order) => order.sellerName) ?? []),
      ...(filters.vendedor === "" ? [] : [filters.vendedor]),
    ]),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title={isSeller ? "Meus pedidos" : "Pedidos"}
        subtitle={
          isSeller
            ? "Os pedidos que você criou, do mais recente para o mais antigo."
            : "Pedidos de todos os vendedores, do mais recente para o mais antigo."
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,280px)_minmax(0,230px)_minmax(0,230px)]">
        <CustomerFilter
          busca={filters.busca}
          onChange={(busca) => changeFilters({ busca })}
        />
        <SelectField
          label="Status"
          value={filters.status ?? ""}
          onChange={(value) =>
            changeFilters({ status: isOrderStatus(value) ? value : null })
          }
          options={STATUS_OPTIONS}
        />
        {isSeller ? null : (
          <SelectField
            label="Vendedor"
            value={filters.vendedor}
            onChange={(vendedor) => changeFilters({ vendedor })}
            options={[
              { value: "", label: "Todos os vendedores" },
              ...sellers.map((seller) => ({ value: seller, label: seller })),
            ]}
          />
        )}
      </div>

      {ordersQuery.isError ? (
        <EmptyState
          description="Não foi possível carregar os pedidos."
          action={
            <Button
              variant="primary"
              onClick={() => void ordersQuery.refetch()}
            >
              Tentar novamente
            </Button>
          }
        />
      ) : (
        <OrderListTable
          orders={data?.orders ?? []}
          showSeller={!isSeller}
          loading={ordersQuery.isPending}
          onOpen={(orderId, state) =>
            void navigate(orderPath(orderId), { state })
          }
        />
      )}

      {data ? (
        <Pagination
          label="Páginas de pedidos"
          page={filters.pagina}
          totalPages={totalPages}
          onPageChange={(pagina) =>
            setSearchParams(filtersToParams({ ...filters, pagina }))
          }
        />
      ) : null}
    </div>
  );
}
