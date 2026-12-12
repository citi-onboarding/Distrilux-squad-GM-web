import { Banner, type BannerTone } from "@/shared/ui/banner";

import type { Draft, OrderStatus } from "../api/orders-schemas";

const TONES: Record<OrderStatus, BannerTone> = {
  RASCUNHO: "warning",
  BLOQUEADO_CREDITO: "warning",
  ENVIANDO: "info",
  ENVIADO: "success",
  ERRO_ENVIO: "danger",
  AGUARDANDO_FINANCEIRO: "warning",
  RECUSADO: "danger",
};

/** The outcome of the last sending or status change, in the tone of the status. */
export function OrderMessage({ order }: { order: Draft }) {
  if (order.message === null) return null;
  return (
    <Banner tone={TONES[order.status]} role="status">
      {order.message}
    </Banner>
  );
}
