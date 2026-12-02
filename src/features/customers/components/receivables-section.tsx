import { useState } from "react";

import { Badge } from "@/shared/ui/badge";
import type { BadgeTone } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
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

export function ReceivablesSection({ receivables }: ReceivablesSectionProps) {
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

      <p role="status" className="text-ink-muted mt-4 text-[13px] font-medium">
        {receivableCountLabel}
      </p>

      {filteredReceivables.length === 0 ? (
        <p className="border-border bg-surface-elevated text-ink-muted mt-4 rounded-md border border-dashed p-6 text-center text-sm">
          Nenhum título encontrado para os filtros selecionados.
        </p>
      ) : (
        <div className="border-border mt-4 overflow-x-auto rounded-md border">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Títulos do cliente</caption>
            <thead className="bg-surface-header border-border border-b">
              <tr>
                <th
                  scope="col"
                  className="text-ink-subtle px-4.5 py-2.5 text-xs font-bold tracking-[0.06em] uppercase"
                >
                  Número do título
                </th>
                <th
                  scope="col"
                  className="text-ink-subtle px-4.5 py-2.5 text-xs font-bold tracking-[0.06em] uppercase"
                >
                  Vencimento
                </th>
                <th
                  scope="col"
                  className="text-ink-subtle px-4.5 py-2.5 text-right text-xs font-bold tracking-[0.06em] uppercase"
                >
                  Valor
                </th>
                <th
                  scope="col"
                  className="text-ink-subtle px-4.5 py-2.5 text-xs font-bold tracking-[0.06em] uppercase"
                >
                  Situação
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredReceivables.map((receivable) => {
                const badge = receivableStatusMeta[receivable.status];

                return (
                  <tr
                    key={receivable.id}
                    className="border-border-subtle ds-row-interactive border-t transition-[background-color,box-shadow]"
                  >
                    <td className="text-ink px-4.5 py-3 font-mono text-[13px] font-semibold">
                      {receivable.documentNumber}
                    </td>
                    <td className="text-ink px-4.5 py-3 text-sm">
                      {formatDueDate(receivable.dueDate)}
                    </td>
                    <td className="font-display text-ink-strong px-4.5 py-3 text-right text-base font-bold tabular-nums">
                      {formatBrl(receivable.amountCents)}
                    </td>
                    <td className="px-4.5 py-3">
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
