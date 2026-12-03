import { useState } from "react";

import { Badge } from "@/shared/ui/badge";
import type { BadgeTone } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { DataTable, type DataTableColumn } from "@/shared/ui/data-table";
import { SelectField } from "@/shared/ui/select-field";
import { TextField } from "@/shared/ui/text-field";

import {
  filterReceivables,
  formatBrl,
  formatDueDate,
} from "../lib/format-customer";
import type { Receivable, ReceivableStatus } from "../types/customer";

export type ReceivablesSectionProps = {
  receivables: readonly Receivable[];
  loading?: boolean;
};

const receivableStatusMeta: Record<
  ReceivableStatus,
  { label: string; tone: BadgeTone }
> = {
  OPEN: { label: "Em aberto", tone: "warning" },
  OVERDUE: { label: "Vencido", tone: "danger" },
  PAID: { label: "Pago", tone: "success" },
};

const receivableFilterOptions = [
  { value: "ALL", label: "Todas as situações" },
  { value: "OPEN", label: "Em aberto" },
  { value: "OVERDUE", label: "Vencido" },
  { value: "PAID", label: "Pago" },
] as const;

const receivableColumns: readonly DataTableColumn<Receivable>[] = [
  {
    id: "documentNumber",
    header: "Número do título",
    tone: "mono",
    render: (receivable) => receivable.documentNumber,
  },
  {
    id: "dueDate",
    header: "Vencimento",
    render: (receivable) => formatDueDate(receivable.dueDate),
  },
  {
    id: "amount",
    header: "Valor",
    align: "right",
    tone: "numeric",
    render: (receivable) => formatBrl(receivable.amountCents),
  },
  {
    id: "status",
    header: "Situação",
    render: (receivable) => {
      const badge = receivableStatusMeta[receivable.status];
      return <Badge tone={badge.tone}>{badge.label}</Badge>;
    },
  },
];

function isReceivableStatusFilter(
  value: string,
): value is "ALL" | ReceivableStatus {
  return (
    value === "ALL" ||
    value === "OPEN" ||
    value === "OVERDUE" ||
    value === "PAID"
  );
}

function SearchIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

export function ReceivablesSection({
  receivables,
  loading = false,
}: ReceivablesSectionProps) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | ReceivableStatus>(
    "ALL",
  );
  const [documentQuery, setDocumentQuery] = useState("");

  const filteredReceivables = filterReceivables(receivables, {
    status: statusFilter,
    documentQuery,
  });

  const receivableCountLabel =
    filteredReceivables.length === 1
      ? "1 título"
      : `${filteredReceivables.length} títulos`;

  return (
    <Card title="Títulos" titleStyle="kicker">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Situação"
          value={statusFilter}
          onChange={(value) => {
            if (isReceivableStatusFilter(value)) {
              setStatusFilter(value);
            }
          }}
          options={receivableFilterOptions}
        />
        <TextField
          label="Número do título"
          value={documentQuery}
          onChange={setDocumentQuery}
          placeholder="Ex.: NF-2026-0841"
          helperText="Filtre por parte do número do título, sem diferenciar maiúsculas de minúsculas."
          leadingIcon={<SearchIcon />}
        />
      </div>

      <DataTable
        className="mt-4"
        caption="Títulos do cliente"
        columns={receivableColumns}
        rows={filteredReceivables}
        getRowKey={(receivable) => receivable.id}
        countLabel={receivableCountLabel}
        loading={loading}
        loadingMessage="Carregando títulos..."
        emptyDescription="Nenhum título encontrado para os filtros selecionados."
      />
    </Card>
  );
}
