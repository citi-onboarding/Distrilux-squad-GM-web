import { ApiError } from "@/shared/lib/api/errors";
import type { BannerTone } from "@/shared/ui/banner";

import { formatDataAsOf } from "./format-customer";

export type CustomerRefreshFeedback = {
  tone: BannerTone;
  role: "status" | "alert";
  message: string;
};

export function customerRefreshSuccessFeedback(
  dataAsOf: string | null,
): CustomerRefreshFeedback {
  return {
    tone: "success",
    role: "status",
    message:
      dataAsOf === null
        ? "Dados atualizados do ERP."
        : `Dados atualizados do ERP em ${formatDataAsOf(dataAsOf)}.`,
  };
}

export function customerRefreshErrorFeedback(
  error: unknown,
  previousDataAsOf: string | null,
): CustomerRefreshFeedback {
  const suffix =
    previousDataAsOf === null
      ? "Os dados ainda não foram sincronizados com o ERP."
      : `Mostrando dados de ${formatDataAsOf(previousDataAsOf)}.`;

  if (error instanceof ApiError && error.status === 429) {
    return {
      tone: "danger",
      role: "alert",
      message: `O ERP atingiu o limite de uso. Não foi possível atualizar agora. ${suffix}`,
    };
  }

  return {
    tone: "danger",
    role: "alert",
    message: `Não foi possível atualizar agora. ${suffix}`,
  };
}
