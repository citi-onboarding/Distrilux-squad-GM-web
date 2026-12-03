import { parseAbsolute } from "@/shared/lib/datetime";

import type {
  ErpSyncMode,
  ErpSyncResource,
  ErpSyncRunResult,
  ErpSyncStatus,
} from "../types/erp-sync";

// ADR-002 of pta-api: the DistriLux day runs in America/Recife.
const recifeTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Recife",
});

export const RESOURCE_NAMES: Record<ErpSyncResource, string> = {
  customers: "clientes",
  products: "produtos",
  receivables: "títulos",
};

const RESULT_LABELS: Record<ErpSyncRunResult, string> = {
  success: "Sucesso",
  partial: "Parcial",
  failed: "Falhou",
};

const MODE_LABELS: Record<ErpSyncMode, string> = {
  full: "Completa",
  incremental: "Incremental",
};

const ERROR_LABELS = new Map<string, string>([
  ["unavailable", "ERP fora do ar"],
  ["rate-limited", "Limite de uso do ERP"],
  ["authentication", "Chave do ERP recusada"],
  ["not-configured", "Chave do ERP não configurada"],
  ["rejected", "Pedido recusado pelo ERP"],
  ["invalid-response", "Resposta inválida do ERP"],
  // Recorded by the API when the portal database failed during a run.
  ["storage", "Falha no banco do portal"],
]);

/** `HH:MM` in America/Recife for an absolute ISO time. */
export function formatRecifeTime(absoluteIso: string): string {
  return recifeTimeFormatter.format(parseAbsolute(absoluteIso));
}

/** "clientes", "clientes e títulos", "clientes, produtos e títulos". */
export function joinResourceNames(
  resources: readonly ErpSyncResource[],
): string {
  const names = resources.map((resource) => RESOURCE_NAMES[resource]);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} e ${names.at(-1) ?? ""}`;
}

export function runResultLabel(result: ErpSyncRunResult): string {
  return RESULT_LABELS[result];
}

export function runModeLabel(mode: ErpSyncMode | null): string {
  return mode === null ? "—" : MODE_LABELS[mode];
}

export function errorKindLabel(errorKind: string | null): string | null {
  if (errorKind === null) return null;
  return ERROR_LABELS.get(errorKind) ?? "Erro desconhecido";
}

export function runDurationSeconds(
  startedAt: string,
  finishedAt: string,
): number {
  return Math.round(
    (parseAbsolute(finishedAt) - parseAbsolute(startedAt)) / 1000,
  );
}

export type SyncIndicator =
  { status: "online" | "offline"; syncedAt: string } | { status: "pending" };

/** The top bar state; null when there is no status to show. */
export function getSyncIndicator(
  status: ErpSyncStatus | undefined,
): SyncIndicator | null {
  if (!status) return null;
  if (status.oldestSuccessAt === null) return { status: "pending" };
  return {
    status: status.erpUnavailable ? "offline" : "online",
    syncedAt: formatRecifeTime(status.oldestSuccessAt),
  };
}

/** The outdated-data warning for a screen's resources, or null. */
export function getStaleWarning(
  status: ErpSyncStatus | undefined,
  resources: readonly ErpSyncResource[],
): string | null {
  if (!status) return null;
  const stale = status.resources.filter(
    (r) => r.stale && resources.includes(r.resource),
  );
  if (stale.length === 0) return null;

  const names = joinResourceNames(stale.map((r) => r.resource));
  const times = stale
    .map((r) => r.lastSuccessAt)
    .filter((time): time is string => time !== null)
    .map((time) => ({ time, at: parseAbsolute(time) }));
  const oldest = times.sort((a, b) => a.at - b.at)[0];

  if (!oldest) {
    return `Os dados de ${names} ainda não foram sincronizados com o ERP.`;
  }
  return `Os dados de ${names} podem estar desatualizados. Última sincronização às ${formatRecifeTime(oldest.time)}.`;
}
