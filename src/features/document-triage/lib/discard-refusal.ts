import { ApiError } from "@/shared/lib/api/errors";

import { problemDetail } from "./triage-upload";

export const DISCARD_FAILED = "Não foi possível descartar. Tente novamente.";

/** A refused discard (`409`) shows the API's sentence; anything else a retry. */
export function discardRefusal(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return problemDetail(error) ?? DISCARD_FAILED;
  }
  return DISCARD_FAILED;
}
