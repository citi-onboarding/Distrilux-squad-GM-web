import { formatCalendarDay } from "@/shared/lib/datetime";
import type { KeyboardEvent, MouseEvent } from "react";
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
  /** Opens the customer's profile from the whole row (S3-21). */
  onOpenCustomer: (row: RiskListRow) => void;
  onRecordCall: (row: RiskListRow) => void;
};

// The row opens the profile; its own controls must not open it too.
function stopAtControl(event: MouseEvent | KeyboardEvent) {
  event.stopPropagation();
}

const SMALL_SECONDARY_LINK =
  "border-border-strong bg-surface-muted text-ink hover:border-border-hover hover:bg-surface-hover inline-flex min-h-8 items-center justify-center rounded-md border px-3 text-[13px] font-semibold whitespace-nowrap no-underline";

export function RiskTable({
  rows,
  showSeller,
  emptyDescription,
  profilePath,
  onOpenCustomer,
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
            onClick={stopAtControl}
            onKeyDown={stopAtControl}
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
      header: "Ações",
      render: (row) => (
        <span className="flex flex-wrap gap-2">
          <Link
            to={profilePath(row.code)}
            onClick={stopAtControl}
            onKeyDown={stopAtControl}
            aria-label={`Ver cliente ${row.legalName}`}
            className={SMALL_SECONDARY_LINK}
          >
            Ver cliente
          </Link>
          <Button
            size="sm"
            onClick={(event) => {
              stopAtControl(event);
              onRecordCall(row);
            }}
            onKeyDown={stopAtControl}
            aria-label={`Registrar ligação para ${row.legalName}`}
          >
            Registrar ligação
          </Button>
        </span>
      ),
    },
  ];

  return (
    <DataTable
      caption="Clientes em risco"
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.code}
      getRowAriaLabel={(row) => `Abrir a ficha de ${row.legalName}`}
      onRowClick={onOpenCustomer}
      emptyDescription={emptyDescription}
    />
  );
}
