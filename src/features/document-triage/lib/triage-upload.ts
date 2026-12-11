import { ApiError } from "@/shared/lib/api/errors";

import { problemSchema } from "../api/document-triage-schemas";

/** The API limit of a document. */
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

export const UPLOAD_FAILED =
  "Não foi possível enviar o documento. Tente novamente.";

/** Why a file cannot be sent, or null when it can. */
export function fileRefusal(file: File): string | null {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return "O arquivo precisa ser um PDF.";
  if (file.size > MAX_DOCUMENT_BYTES) return "O PDF passa do limite de 10 MB.";
  return null;
}

/** The Portuguese sentence of an API refusal (`detail`), if any. */
export function problemDetail(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  const problem = problemSchema.safeParse(error.body);
  return problem.success ? problem.data.detail : null;
}

/** The refusals whose sentence the API writes for the person. */
const SENTENCE_STATUSES = new Set([400, 413, 415, 429]);

export function uploadFailure(error: unknown): string {
  if (error instanceof ApiError && SENTENCE_STATUSES.has(error.status)) {
    return problemDetail(error) ?? UPLOAD_FAILED;
  }
  return UPLOAD_FAILED;
}
