import type { MouseEvent } from "react";
import { Link } from "react-router-dom";

import { DataTable, type DataTableColumn } from "@/shared/ui/data-table";

import type { CustomerSummary } from "../api/customers-schemas";
import { customerProfilePath } from "../lib/customer-paths";
import {
  formatBrl,
  formatCityState,
  formatCnpj,
  formatCustomerCount,
} from "../lib/format-customer";
import { CustomerStatusBadge } from "./customer-status-badge";

export type CustomerResultsTableProps = {
  customers: readonly CustomerSummary[];
  total: number;
  showSeller: boolean;
  searching: boolean;
  loading: boolean;
  onOpen: (code: string) => void;
};

// The row already opens the profile; the link must not open it twice.
function stopRowClick(event: MouseEvent) {
  event.stopPropagation();
}

export function CustomerResultsTable({
  customers,
  total,
  showSeller,
  searching,
  loading,
  onOpen,
}: CustomerResultsTableProps) {
  const columns: DataTableColumn<CustomerSummary>[] = [
    {
      id: "code",
      header: "Código",
      tone: "mono",
      render: (customer) => (
        <Link
          to={customerProfilePath(customer.code)}
          onClick={stopRowClick}
          className="text-brand hover:text-brand-light font-semibold"
        >
          {customer.code}
        </Link>
      ),
    },
    {
      id: "legalName",
      header: "Razão social",
      render: (customer) => customer.legalName,
    },
    {
      id: "cnpj",
      header: "CNPJ",
      tone: "mono",
      cellClassName: "whitespace-nowrap",
      render: (customer) => formatCnpj(customer.cnpj),
    },
    {
      id: "cityState",
      header: "Cidade/UF",
      render: (customer) => formatCityState(customer.city, customer.state),
    },
    ...(showSeller
      ? [
          {
            id: "seller",
            header: "Vendedor",
            render: (customer: CustomerSummary) => customer.sellerName,
          },
        ]
      : []),
    {
      id: "status",
      header: "Status",
      render: (customer) => <CustomerStatusBadge status={customer.status} />,
    },
    {
      id: "available",
      header: "Limite disponível",
      align: "right",
      cellClassName: "whitespace-nowrap tabular-nums",
      render: (customer) =>
        customer.availableCents === null
          ? "—"
          : formatBrl(customer.availableCents),
    },
  ];

  return (
    <DataTable
      caption="Clientes encontrados"
      columns={columns}
      rows={customers}
      getRowKey={(customer) => customer.code}
      getRowAriaLabel={(customer) => `${customer.code} · ${customer.legalName}`}
      onRowClick={(customer) => onOpen(customer.code)}
      countLabel={formatCustomerCount(total)}
      loading={loading}
      loadingMessage="Carregando clientes..."
      emptyDescription={
        searching
          ? "Nenhum cliente encontrado na sua busca."
          : "Nenhum cliente encontrado."
      }
      minWidthClassName="min-w-[760px]"
    />
  );
}
