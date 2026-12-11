import { Badge } from "@/shared/ui/badge";
import { DataTable, type DataTableColumn } from "@/shared/ui/data-table";

import type { Contract } from "../api/supply-contracts-schemas";
import {
  formatDay,
  handledLine,
  SITUATION_TONES,
} from "../lib/contract-labels";

const COLUMNS: readonly DataTableColumn<Contract>[] = [
  {
    id: "customer",
    header: "Cliente",
    render: (row) => (
      <div className="flex flex-col">
        <span>{row.customer.legalName}</span>
        <span className="text-ink-subtle text-xs">{row.customer.code}</span>
      </div>
    ),
  },
  {
    id: "number",
    header: "Contrato",
    render: (row) => (
      <div className="flex flex-col">
        <span>{row.number}</span>
        {row.autoRenewal ? (
          <span className="text-ink-subtle text-xs">renova sozinho</span>
        ) : null}
      </div>
    ),
  },
  {
    id: "end",
    header: "Fim da vigência",
    render: (row) => formatDay(row.endDate),
  },
  {
    id: "notice",
    header: "Aviso prévio",
    render: (row) => `${String(row.noticeDays)} dias`,
  },
  {
    id: "deadline",
    header: "Data limite de aviso",
    render: (row) => formatDay(row.noticeDeadline),
  },
  {
    id: "situation",
    header: "Situação",
    render: (row) => (
      <Badge tone={SITUATION_TONES[row.situation.kind]}>
        {row.situation.label}
      </Badge>
    ),
  },
  {
    id: "handled",
    header: "Aviso tratado",
    render: (row) => handledLine(row.noticeHandled),
  },
];

/** Every contract, in the API's order (notice deadline, then number). */
export function ContractsTable({ rows }: { rows: readonly Contract[] }) {
  return (
    <DataTable
      caption="Contratos"
      countLabel="Contratos"
      columns={COLUMNS}
      rows={rows}
      getRowKey={(row) => String(row.id)}
      emptyDescription="Nenhum contrato cadastrado."
      minWidthClassName="min-w-[860px]"
    />
  );
}
