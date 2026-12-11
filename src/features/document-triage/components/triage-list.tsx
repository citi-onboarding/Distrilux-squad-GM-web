import { Link } from "react-router-dom";

import { DataTable, type DataTableColumn } from "@/shared/ui/data-table";

import type { ListedTriage } from "../api/document-triage-schemas";
import { formatSentAt, kindLabel } from "../lib/triage-labels";
import { TRIAGE_LINK_CLASSES, triageResultPath } from "../lib/triage-paths";

const COLUMNS: readonly DataTableColumn<ListedTriage>[] = [
  {
    id: "document",
    header: "Documento",
    render: (row) => (
      <Link to={triageResultPath(row.id)} className={TRIAGE_LINK_CLASSES}>
        {row.fileName}
      </Link>
    ),
  },
  {
    id: "sentAt",
    header: "Enviado em",
    render: (row) => formatSentAt(row.uploadedAt),
  },
  {
    id: "sentBy",
    header: "Enviado por",
    render: (row) => row.uploadedBy.nome,
  },
  { id: "kind", header: "Tipo", render: (row) => kindLabel(row.kind) },
  {
    id: "customer",
    header: "Cliente",
    render: (row) => row.customer?.legalName ?? "—",
  },
  { id: "status", header: "Situação", render: (row) => row.status.label },
];

/** The recent triages, in the API's order; the sender only for a manager. */
export function TriageList({
  rows,
  showSender,
}: {
  rows: readonly ListedTriage[];
  showSender: boolean;
}) {
  return (
    <DataTable
      caption="Triagens recentes"
      countLabel="Triagens recentes"
      columns={
        showSender
          ? COLUMNS
          : COLUMNS.filter((column) => column.id !== "sentBy")
      }
      rows={rows}
      getRowKey={(row) => row.id}
      emptyDescription="Nenhum documento enviado ainda."
      minWidthClassName="min-w-[720px]"
    />
  );
}
