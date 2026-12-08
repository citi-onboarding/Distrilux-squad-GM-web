import { ApiError } from "@/shared/lib/api/errors";

/** A sending that failed without a Portuguese refusal. */
export const SEND_FAILED = "Não foi possível enviar o pedido. Tente de novo.";

/** The Portuguese message of a refusal (`detail` of the Problem Details), if any. */
export function refusalDetail(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  const body = error.body;
  if (
    typeof body === "object" &&
    body !== null &&
    "detail" in body &&
    typeof body.detail === "string"
  ) {
    return body.detail;
  }
  return null;
}
