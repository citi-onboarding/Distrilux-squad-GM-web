import { formatBrl } from "@/shared/lib/format-money";
import { DataTable } from "@/shared/ui/data-table";

export type InvoicingRow = {
  name: string | null;
  currentCents: number;
  previousCents: number;
};

export type InvoicingTableProps = {
  caption: string;
  nameHeader: string;
  rows: readonly InvoicingRow[];
};

/** Invoicing of the week and of the previous period, in the order of the API. */
export function InvoicingTable({
  caption,
  nameHeader,
  rows,
}: InvoicingTableProps) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="text-ink-strong m-0 text-lg font-bold">{caption}</h2>
      <DataTable
        caption={caption}
        rows={rows}
        getRowKey={(row) => row.name ?? "-"}
        emptyDescription="Nenhum faturamento nesta semana nem na anterior."
        columns={[
          {
            id: "name",
            header: nameHeader,
            render: (row) => row.name ?? "Sem cadastro sincronizado",
          },
          {
            id: "current",
            header: "Semana",
            align: "right",
            cellClassName: "whitespace-nowrap",
            render: (row) => formatBrl(row.currentCents),
          },
          {
            id: "previous",
            header: "Semana anterior",
            align: "right",
            cellClassName: "whitespace-nowrap",
            render: (row) => formatBrl(row.previousCents),
          },
        ]}
      />
    </section>
  );
}
