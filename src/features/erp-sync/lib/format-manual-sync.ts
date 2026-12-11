import { ApiError } from "@/shared/lib/api/errors";
import type { BannerTone } from "@/shared/ui/banner";

import {
  COOLDOWN_PROBLEM_TYPE,
  ERP_RATE_LIMIT_PROBLEM_TYPE,
  triggerErpSyncProblemSchema,
  type ManualErpSyncResult,
} from "../api/erp-sync-schemas";
import { formatRecifeTime, joinResourceNames } from "./format-erp-sync";

export type ManualSyncFeedback = {
  tone: BannerTone;
  role: "status" | "alert";
  message: string;
};

export function manualSyncSuccessFeedback({
  run,
  status,
}: ManualErpSyncResult): ManualSyncFeedback {
  const updatedTime = formatRecifeTime(
    status.oldestSuccessAt ?? run.finishedAt,
  );
  if (run.result === "partial") {
    const failed = run.resources
      .filter((entry) => !entry.ok)
      .map((entry) => entry.resource);
    const failedNames = joinResourceNames(failed);
    return {
      tone: "warning",
      role: "status",
      message:
        status.oldestSuccessAt === null
          ? `Sincronização concluída parcialmente (falha em ${failedNames}).`
          : `Sincronização concluída parcialmente (falha em ${failedNames}). Dados completos das ${updatedTime}.`,
    };
  }
  return {
    tone: "success",
    role: "status",
    message: `Sincronização concluída. Dados atualizados às ${updatedTime}.`,
  };
}

export function manualSyncErrorFeedback(
  error: unknown,
  previousSyncedAt: string | null,
): ManualSyncFeedback {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return {
        tone: "warning",
        role: "status",
        message:
          "Já existe uma sincronização com o ERP em andamento. Aguarde a conclusão.",
      };
    }
    if (error.status === 429) {
      const parsed = triggerErpSyncProblemSchema.safeParse(error.body);
      if (
        parsed.success &&
        parsed.data.type === COOLDOWN_PROBLEM_TYPE &&
        parsed.data.retryAfterAt !== undefined
      ) {
        return {
          tone: "warning",
          role: "status",
          message: `Uma sincronização manual foi iniciada há menos de 5 minutos. Tente novamente às ${formatRecifeTime(parsed.data.retryAfterAt)}.`,
        };
      }
      if (parsed.success && parsed.data.type === ERP_RATE_LIMIT_PROBLEM_TYPE) {
        return {
          tone: "danger",
          role: "alert",
          message:
            previousSyncedAt === null
              ? "Não foi possível atualizar agora porque o ERP atingiu o limite de uso."
              : `Não foi possível atualizar agora porque o ERP atingiu o limite de uso. Mantendo dados das ${formatRecifeTime(previousSyncedAt)}.`,
        };
      }
    }
  }

  return {
    tone: "danger",
    role: "alert",
    message:
      previousSyncedAt === null
        ? "Não foi possível atualizar agora."
        : `Não foi possível atualizar agora. Mantendo dados das ${formatRecifeTime(previousSyncedAt)}.`,
  };
}
