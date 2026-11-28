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
    <Card title="Títulos">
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
        />
      </div>

      <p role="status" className="text-ink-muted mt-4 text-sm">
        {receivableCountLabel}
      </p>

      {filteredReceivables.length === 0 ? (
        <p className="border-border bg-surface-muted text-ink-muted mt-4 rounded-md border p-4 text-base">
          Nenhum título encontrado para os filtros selecionados.
        </p>
      ) : (
        <div className="border-border mt-4 overflow-x-auto rounded-md border">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Títulos do cliente</caption>
            <thead className="bg-surface-muted">
              <tr>
                <th
                  scope="col"
                  className="text-ink-muted px-4 py-3 text-sm font-medium"
                >
                  Número do título
                </th>
                <th
                  scope="col"
                  className="text-ink-muted px-4 py-3 text-sm font-medium"
                >
                  Vencimento
                </th>
                <th
                  scope="col"
                  className="text-ink-muted px-4 py-3 text-right text-sm font-medium"
                >
                  Valor
                </th>
                <th
                  scope="col"
                  className="text-ink-muted px-4 py-3 text-sm font-medium"
                >
                  Situação
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredReceivables.map((receivable) => {
                const badge = receivableStatusMeta[receivable.status];

                return (
                  <tr key={receivable.id} className="border-border border-t">
                    <td className="text-ink px-4 py-3 text-base font-medium">
                      {receivable.documentNumber}
                    </td>
                    <td className="text-ink px-4 py-3 text-base">
                      {formatDueDate(receivable.dueDate)}
                    </td>
                    <td className="text-ink px-4 py-3 text-right text-base tabular-nums">
                      {formatBrl(receivable.amount)}
                    </td>
                    <td className="px-4 py-3">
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
