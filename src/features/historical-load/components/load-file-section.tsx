import { useId, useState } from "react";

import { Badge, type BadgeTone } from "@/shared/ui/badge";
import { DataTable } from "@/shared/ui/data-table";
import { DescriptionList } from "@/shared/ui/description-list";
import { KpiCard } from "@/shared/ui/kpi-card";

import type {
  LoadFile,
  LoadProblemKind,
  PendingLoadRow,
} from "../api/historical-load-schemas";
import { formatCount, kindLabel, ruleLabel } from "../lib/load-labels";

const KIND_TONES: Record<LoadProblemKind, BadgeTone> = {
  corrected: "info",
  discarded: "neutral",
  pending: "warning",
};

const PROBLEMS_CAPTION = "Correções e descartes por tipo de problema";

/** One pending row: closed, its first reason; open, its original line. */
function PendingRow({ row }: { row: PendingLoadRow }) {
  const [open, setOpen] = useState(false);
  const detailId = useId();
  const firstReason = row.reasons[0];
  const summary = `Linha ${String(row.rowNumber)}${
    firstReason ? `: ${ruleLabel(firstReason.rule)}` : ""
  }`;

  return (
    <li className="border-border-subtle border-b last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detailId}
        onClick={() => setOpen((current) => !current)}
        className="text-ink hover:bg-surface-hover flex min-h-10 w-full items-center gap-2 px-3 py-2 text-left text-sm"
      >
        <span aria-hidden="true">{open ? "▾" : "▸"}</span>
        {summary}
      </button>
      {open ? (
        <div id={detailId} className="flex flex-col gap-3 px-3 pb-4">
          <h4 className="text-ink-strong m-0 text-sm font-bold">
            Linha original
          </h4>
          <DescriptionList
            columns={2}
            items={row.original.map(({ column, value }) => ({
              label: column,
              value: value ?? "(vazio)",
              mono: true,
            }))}
          />
          <ul className="text-ink-muted m-0 flex list-none flex-col gap-1 p-0 text-[13px]">
            {row.reasons.map((reason) => (
              <li key={reason.rule}>{ruleLabel(reason.rule)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

export type LoadFileSectionProps = {
  file: LoadFile;
};

/** A file of the load: its counts, its problems by kind, and its pending rows. */
export function LoadFileSection({ file }: LoadFileSectionProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="ds-card border-border flex min-w-0 flex-col gap-5 rounded-xl border p-5"
    >
      <h2
        id={headingId}
        className="text-ink-strong m-0 font-mono text-lg font-bold break-all"
      >
        {file.fileName}
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Lidas" value={formatCount(file.read)} />
        <KpiCard
          label="Carregadas"
          value={formatCount(file.loaded)}
          supportingText={`${formatCount(file.corrected)} com correção`}
        />
        <KpiCard label="Descartadas" value={formatCount(file.discarded)} />
        <KpiCard label="Pendentes" value={formatCount(file.pending)} />
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <h3 className="text-ink-strong m-0 text-base font-bold">
          {PROBLEMS_CAPTION}
        </h3>
        <DataTable
          caption={PROBLEMS_CAPTION}
          rows={file.problems}
          getRowKey={(problem) => `${problem.rule}:${problem.kind}`}
          emptyDescription="Nenhuma correção nem descarte."
          columns={[
            {
              id: "problem",
              header: "Problema",
              render: (problem) => ruleLabel(problem.rule),
            },
            {
              id: "kind",
              header: "Tipo",
              render: (problem) => (
                <Badge tone={KIND_TONES[problem.kind]}>
                  {kindLabel(problem.kind)}
                </Badge>
              ),
            },
            {
              id: "rows",
              header: "Linhas",
              align: "right",
              render: (problem) => formatCount(problem.rows),
            },
          ]}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <h3 className="text-ink-strong m-0 text-base font-bold">Pendências</h3>
        {file.pendingRows.length === 0 ? (
          <p className="text-ink-muted m-0 text-sm">Nenhuma pendência.</p>
        ) : (
          <ul className="border-border m-0 list-none rounded-lg border p-0">
            {file.pendingRows.map((row) => (
              <PendingRow key={row.rowNumber} row={row} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
