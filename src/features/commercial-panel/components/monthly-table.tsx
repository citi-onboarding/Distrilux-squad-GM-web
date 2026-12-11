import { formatBrl } from "@/shared/lib/format-money";
import { DataTable } from "@/shared/ui/data-table";

import type { InvoicingMonth } from "../api/commercial-panel-schemas";
import { formatMonthLabel } from "../lib/panel-month";

export type MonthlyTableProps = {
  months: readonly InvoicingMonth[];
};

const CAPTION = "Faturamento por mês";

/** The chart's numbers, one row per month in the order of the API. */
export function MonthlyTable({ months }: MonthlyTableProps) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="text-ink-strong m-0 text-lg font-bold">{CAPTION}</h2>
      <DataTable
        caption={CAPTION}
        rows={months}
        getRowKey={(row) => row.month}
        emptyDescription="Nenhum mês para mostrar."
        columns={[
          {
            id: "month",
            header: "Mês",
            cellClassName: "whitespace-nowrap",
            render: (row) => formatMonthLabel(row.month, row.partial),
          },
          {
            id: "history",
            header: "Histórico das planilhas",
            align: "right",
            cellClassName: "whitespace-nowrap",
            render: (row) => formatBrl(row.historyCents),
          },
          {
            id: "erp",
            header: "ERP",
            align: "right",
            cellClassName: "whitespace-nowrap",
            render: (row) => formatBrl(row.erpCents),
          },
          {
            id: "total",
            header: "Total",
            align: "right",
            cellClassName: "whitespace-nowrap",
            render: (row) => formatBrl(row.totalCents),
          },
        ]}
      />
    </section>
  );
}
