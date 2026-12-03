import { Badge, type BadgeTone } from "@/shared/ui/badge";
import { Banner } from "@/shared/ui/banner";
import { Card } from "@/shared/ui/card";
import { Spinner } from "@/shared/ui/spinner";

import {
  errorKindLabel,
  formatRecifeTime,
  RESOURCE_NAMES,
  runDurationSeconds,
  runModeLabel,
  runResultLabel,
} from "../lib/format-erp-sync";
import type { ErpSyncRun, ErpSyncRunResult } from "../types/erp-sync";

export type SyncRunsListProps = {
  runs: readonly ErpSyncRun[] | undefined;
  isLoading: boolean;
  isError: boolean;
};

const RESULT_TONES: Record<ErpSyncRunResult, BadgeTone> = {
  success: "success",
  partial: "warning",
  failed: "danger",
};

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function SyncRunsList({ runs, isLoading, isError }: SyncRunsListProps) {
  if (isLoading) {
    return (
      <div
        role="status"
        className="text-ink-secondary flex items-center gap-3 text-sm"
      >
        <Spinner size="sm" />
        <span>Carregando sincronizações...</span>
      </div>
    );
  }

  if (isError || !runs) {
    return (
      <Banner tone="danger" role="alert">
        Não foi possível carregar as sincronizações.
      </Banner>
    );
  }

  if (runs.length === 0) {
    return <p className="text-ink-secondary">Nenhuma sincronização hoje.</p>;
  }

  return (
    <ol aria-label="Sincronizações de hoje" className="flex flex-col gap-4">
      {runs.map((run) => (
        <li key={run.id}>
          <Card padding="md">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-ink-strong font-semibold">
                Início {formatRecifeTime(run.startedAt)}
              </span>
              <span className="text-ink-muted text-sm">
                {runDurationSeconds(run.startedAt, run.finishedAt)} s
              </span>
              <Badge tone={RESULT_TONES[run.result]}>
                {runResultLabel(run.result)}
              </Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="text-ink-muted">
                  <tr>
                    <th scope="col" className="py-1.5 pr-3 font-medium">
                      Recurso
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-medium">
                      Modo
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-medium">
                      Lidos
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-medium">
                      Alterados
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-medium">
                      Rejeitados
                    </th>
                    <th scope="col" className="py-1.5 font-medium">
                      Erro
                    </th>
                  </tr>
                </thead>
                <tbody className="text-ink">
                  {run.resources.map((resource) => (
                    <tr
                      key={resource.resource}
                      className="border-border-subtle border-t"
                    >
                      <th scope="row" className="py-1.5 pr-3 font-medium">
                        {capitalize(RESOURCE_NAMES[resource.resource])}
                      </th>
                      <td className="py-1.5 pr-3">
                        {runModeLabel(resource.mode)}
                      </td>
                      <td className="py-1.5 pr-3 tabular-nums">
                        {resource.read}
                      </td>
                      <td className="py-1.5 pr-3 tabular-nums">
                        {resource.changed}
                      </td>
                      <td className="py-1.5 pr-3 tabular-nums">
                        {resource.rejected}
                      </td>
                      <td
                        className={
                          resource.ok
                            ? "text-ink-muted py-1.5"
                            : "text-danger py-1.5"
                        }
                      >
                        {errorKindLabel(resource.errorKind) ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </li>
      ))}
    </ol>
  );
}
