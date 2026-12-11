export const TRIAGE_HOME_PATH = "/importar";

/** The links of the triage screens. */
export const TRIAGE_LINK_CLASSES =
  "text-brand hover:text-brand-light font-semibold";

export function triageResultPath(id: string): string {
  return `${TRIAGE_HOME_PATH}/${encodeURIComponent(id)}`;
}

/** The draft screen opens the customer's open draft. */
export function draftPath(customerCode: string): string {
  return `/pedidos/novo?cliente=${encodeURIComponent(customerCode)}`;
}

export function orderPath(orderId: number): string {
  return `/pedidos/${String(orderId)}`;
}

/** The S3-08 screen where the manager checks the proposed registration. */
export function contractCheckPath(documentId: string): string {
  return `/contratos/conferir/${encodeURIComponent(documentId)}`;
}
