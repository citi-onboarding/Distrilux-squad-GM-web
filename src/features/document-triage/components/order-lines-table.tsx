import { DataTable, type DataTableColumn } from "@/shared/ui/data-table";

import type { TriageOrderItem } from "../api/document-triage-schemas";

type Row = TriageOrderItem & { position: number };

function printed(item: TriageOrderItem): string {
  const parts = [item.description];
  if (item.productCode) parts.push(`código ${item.productCode}`);
  if (item.quantity !== null) {
    parts.push(`${String(item.quantity)}${item.unit ? ` ${item.unit}` : ""}`);
  }
  return parts.join(" · ");
}

function situation(item: TriageOrderItem): string {
  switch (item.match.status) {
    case "matched":
      return "Conferido";
    case "review":
      return ["Revisar", ...item.match.reasons].join(": ");
    case "no_match":
      return "Sem produto do catálogo";
  }
}

const COLUMNS: readonly DataTableColumn<Row>[] = [
  {
    id: "printed",
    header: "Trecho do documento",
    render: (row) => printed(row),
  },
  {
    id: "product",
    header: "Produto do catálogo",
    render: (row) =>
      row.match.product
        ? `${row.match.product.code} · ${row.match.product.description}`
        : "—",
  },
  {
    id: "situation",
    header: "Situação",
    render: (row) => situation(row),
  },
];

/** Every line read, with its catalog product and situation (S3-07). */
export function OrderLinesTable({
  items,
}: {
  items: readonly TriageOrderItem[];
}) {
  const rows = items.map((item, index) => ({ ...item, position: index + 1 }));
  return (
    <DataTable
      caption={`Itens lidos · ${String(items.length)}`}
      countLabel={`Itens lidos · ${String(items.length)}`}
      columns={COLUMNS}
      rows={rows}
      getRowKey={(row) => String(row.position)}
      minWidthClassName="min-w-[640px]"
    />
  );
}
