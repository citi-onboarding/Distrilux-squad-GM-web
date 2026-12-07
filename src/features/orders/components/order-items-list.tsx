import { formatBrl } from "@/shared/lib/format-money";
import { DataTable } from "@/shared/ui/data-table";

import type { DraftItem } from "../api/orders-schemas";

/** The items of an order that can no longer be changed. */
export function OrderItemsList({ items }: { items: DraftItem[] }) {
  return (
    <DataTable
      caption="Itens do pedido"
      rows={items}
      getRowKey={(item) => item.productCode}
      minWidthClassName="min-w-[560px]"
      columns={[
        {
          id: "code",
          header: "Código",
          tone: "mono",
          render: (item) => item.productCode,
        },
        {
          id: "product",
          header: "Produto",
          render: (item) => item.description,
        },
        { id: "unit", header: "Un", render: (item) => item.unit },
        {
          id: "quantity",
          header: "Qtd",
          align: "right",
          cellClassName: "tabular-nums",
          render: (item) => item.quantity,
        },
        {
          id: "price",
          header: "Preço de tabela",
          align: "right",
          cellClassName: "whitespace-nowrap tabular-nums",
          render: (item) => formatBrl(item.unitPriceCents),
        },
        {
          id: "subtotal",
          header: "Subtotal",
          align: "right",
          cellClassName: "whitespace-nowrap tabular-nums",
          render: (item) => formatBrl(item.subtotalCents),
        },
      ]}
    />
  );
}
