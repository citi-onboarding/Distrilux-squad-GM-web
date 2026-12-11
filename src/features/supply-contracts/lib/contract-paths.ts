export const CONTRACTS_PATH = "/contratos";

export const CONTRACT_LINK_CLASSES =
  "text-brand hover:text-brand-light font-semibold";

/** The triage a contract came from (S3-09). */
export function contractTriagePath(documentId: string): string {
  return `/importar/${encodeURIComponent(documentId)}`;
}
