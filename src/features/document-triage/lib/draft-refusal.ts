import { ApiError } from "@/shared/lib/api/errors";

import { draftConflictSchema } from "../api/document-triage-schemas";

import { problemDetail } from "./triage-upload";

export const OTHER_PORTFOLIO =
  "Esse cliente é de outra carteira. Escolha um cliente da sua carteira.";
export const DRAFT_FAILED =
  "Não foi possível criar o rascunho. Tente novamente.";

/** What a refused draft means for the screen. */
export type DraftRefusal =
  | { kind: "open-draft"; orderId: number }
  | { kind: "message"; text: string; orderId: number | null };

export function draftRefusal(error: unknown): DraftRefusal {
  if (!(error instanceof ApiError)) {
    return { kind: "message", text: DRAFT_FAILED, orderId: null };
  }
  if (error.status === 403) {
    return { kind: "message", text: OTHER_PORTFOLIO, orderId: null };
  }
  if (error.status === 409) {
    const conflict = draftConflictSchema.safeParse(error.body);
    const open = conflict.success ? (conflict.data.openOrder ?? null) : null;
    // Only an open draft can take the lines: ask the person what to do.
    if (open?.status === "RASCUNHO") {
      return { kind: "open-draft", orderId: open.id };
    }
    const order =
      open ?? (conflict.success ? (conflict.data.draftOrder ?? null) : null);
    return {
      kind: "message",
      text: problemDetail(error) ?? DRAFT_FAILED,
      orderId: order?.id ?? null,
    };
  }
  if (error.status === 422 || error.status === 400) {
    return {
      kind: "message",
      text: problemDetail(error) ?? DRAFT_FAILED,
      orderId: null,
    };
  }
  return { kind: "message", text: DRAFT_FAILED, orderId: null };
}
