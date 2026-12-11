import type { BadgeTone } from "@/shared/ui/badge";

import type { OrderStatus } from "../api/orders-schemas";

/** How each status reads in the order list, the detail, and the history (RN-12). */
export const ORDER_STATUS_LABELS: Record<
  OrderStatus,
  { label: string; tone: BadgeTone }
> = {
  RASCUNHO: { label: "Rascunho", tone: "neutral" },
  BLOQUEADO_CREDITO: { label: "Bloqueado por crédito", tone: "warning" },
  ENVIANDO: { label: "Enviando", tone: "info" },
  ENVIADO: { label: "Enviado ao ERP", tone: "success" },
  ERRO_ENVIO: { label: "Erro de envio", tone: "danger" },
  AGUARDANDO_FINANCEIRO: { label: "Aguardando financeiro", tone: "warning" },
  RECUSADO: { label: "Recusado", tone: "danger" },
};

/** The statuses in the order a filter offers them. */
export const ORDER_STATUSES: readonly OrderStatus[] = [
  "RASCUNHO",
  "BLOQUEADO_CREDITO",
  "ENVIANDO",
  "ENVIADO",
  "ERRO_ENVIO",
  "AGUARDANDO_FINANCEIRO",
  "RECUSADO",
];

export function isOrderStatus(value: string | null): value is OrderStatus {
  return ORDER_STATUSES.includes(value as OrderStatus);
}
