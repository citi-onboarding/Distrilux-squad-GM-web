import type { MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";

import { formatBrl } from "@/shared/lib/format-money";
import { Badge } from "@/shared/ui/badge";
import { DataTable, type DataTableColumn } from "@/shared/ui/data-table";

import type { ListedOrder } from "../api/orders-schemas";
import { formatOrderDate } from "../lib/order-format";
import { orderPath, type OrderDetailState } from "../lib/order-paths";
import { ORDER_STATUS_LABELS } from "../lib/order-status";

export type OrderListTableProps = {
  orders: readonly ListedOrder[];
  showSeller: boolean;
  loading: boolean;
  onOpen: (orderId: number, state: OrderDetailState) => void;
};

// The row already opens the order; the link must not open it twice.
function stopRowClick(event: MouseEvent) {
  event.stopPropagation();
}

export function OrderListTable({
  orders,
  showSeller,
  loading,
  onOpen,
}: OrderListTableProps) {
  const location = useLocation();
  const detailState: OrderDetailState = {
    from: `${location.pathname}${location.search}`,
  };
  const columns: DataTableColumn<ListedOrder>[] = [
    {
      id: "id",
      header: "Pedido",
      tone: "mono",
      render: (order) => (
        <Link
          to={orderPath(order.id)}
          state={detailState}
          onClick={stopRowClick}
          className="text-brand hover:text-brand-light font-semibold"
        >
          #{order.id}
        </Link>
      ),
    },
    {
      id: "customer",
      header: "Cliente",
      render: (order) => order.customer.legalName,
    },
    ...(showSeller
      ? [
          {
            id: "seller",
            header: "Vendedor",
            render: (order: ListedOrder) => order.sellerName,
          },
        ]
      : []),
    {
      id: "createdAt",
      header: "Data",
      cellClassName: "whitespace-nowrap",
      render: (order) => formatOrderDate(order.createdAt),
    },
    {
      id: "status",
      header: "Status",
      render: (order) => {
        const status = ORDER_STATUS_LABELS[order.status];
        return <Badge tone={status.tone}>{status.label}</Badge>;
      },
    },
    {
      id: "erpNumber",
      header: "Nº ERP",
      tone: "mono",
      render: (order) =>
        order.erpNumber === null ? "—" : String(order.erpNumber),
    },
    {
      id: "total",
      header: "Total",
      align: "right",
      cellClassName: "whitespace-nowrap tabular-nums",
      render: (order) => formatBrl(order.totalCents),
    },
  ];

  return (
    <DataTable
      caption="Pedidos"
      columns={columns}
      rows={orders}
      getRowKey={(order) => String(order.id)}
      getRowAriaLabel={(order) =>
        `Pedido #${String(order.id)} · ${order.customer.legalName}`
      }
      onRowClick={(order) => onOpen(order.id, detailState)}
      loading={loading}
      loadingMessage="Carregando pedidos..."
      emptyDescription="Nenhum pedido com esses filtros."
      minWidthClassName="min-w-[860px]"
    />
  );
}
