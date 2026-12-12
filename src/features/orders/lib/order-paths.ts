/** The order list (S2-11). */
export const ORDER_LIST_PATH = "/pedidos";

/** The detail of an order (S2-11). */
export function orderPath(orderId: number): string {
  return `${ORDER_LIST_PATH}/${String(orderId)}`;
}

/** The largest id PostgreSQL's `serial` keeps. */
const MAX_ORDER_ID = 2_147_483_647;

/** The Fila do financeiro (S3-14); its orders open the detail. */
export const FINANCE_QUEUE_PATH = "/fila";

/** The order id of an address, or null when it cannot be an order. */
export function readOrderId(value: string | undefined): number | null {
  if (value === undefined || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return id >= 1 && id <= MAX_ORDER_ID ? id : null;
}

/** Where the detail came from, so **Voltar** returns to the filtered list. */
export type OrderDetailState = { from?: string };
