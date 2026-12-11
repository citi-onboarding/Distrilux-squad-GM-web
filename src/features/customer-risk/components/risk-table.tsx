import { formatCalendarDay } from "@/shared/lib/datetime";
import { Link } from "react-router-dom";

import { formatBrl } from "@/shared/lib/format-money";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { DataTable, type DataTableColumn } from "@/shared/ui/data-table";

import type { RiskListRow } from "../api/customer-risk-schemas";
import { bandLabel, formatCallLine } from "../lib/risk-labels";

export type RiskTableProps = {
  rows: readonly RiskListRow[];
  showSeller: boolean;
  emptyDescription: string;
  /** The customer's profile; given by the page, since features do not import each other. */
  profilePath: (code: string) => string;
  onRecordCall: (row: RiskListRow) => void;
};

export function RiskTable({
  rows,
  showSeller,
  emptyDescription,
  profilePath,
  onRecordCall,
}: RiskTableProps) {
  const columns: DataTableColumn<RiskListRow>[] = [
    {
      id: "customer",
      header: "Cliente",
      render: (row) => (
        <span className="flex flex-col">
          <Link
            to={profilePath(row.code)}
            className="text-brand hover:text-brand-light font-semibold"
          >
            {row.legalName}
          </Link>
          <span className="text-ink-muted font-mono text-xs">{row.code}</span>
        </span>
      ),
    },
    ...(showSeller
      ? [
          {
            id: "seller",
            header: "Vendedor",
            render: (row: RiskListRow) => row.sellerName,
          },
        ]
      : []),
    {
      id: "band",
      header: "Faixa",
      render: (row) => (
        <Badge tone={row.band === "ALTO" ? "danger" : "warning"}>
          {bandLabel(row.band)}
        </Badge>
      ),
    },
    {
      id: "reason",
      header: "Motivo",
      cellClassName: "min-w-[220px]",
      render: (row) => row.reason,
    },
    {
      id: "lastPurchase",
      header: "Última compra",
      cellClassName: "whitespace-nowrap",
      render: (row) => formatCalendarDay(row.lastPurchaseOn),
    },
    {
      id: "revenue",
      header: "Faturamento 12 meses",
      align: "right",
      cellClassName: "whitespace-nowrap",
      render: (row) => formatBrl(row.revenue12mCents),
    },
    {
      id: "lastCall",
      header: "Última ligação",
      cellClassName: "min-w-[180px] text-[13px]",
      render: (row) =>
        row.lastCall ? formatCallLine(row.lastCall) : "Nenhuma",
    },
    {
      id: "action",
      header: "Ação",
      render: (row) => (
        <Button
          size="sm"
          onClick={() => onRecordCall(row)}
          aria-label={`Registrar ligação para ${row.legalName}`}
        >
          Registrar ligação
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      caption="Clientes em risco"
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.code}
      emptyDescription={emptyDescription}
    />
  );
}
