export function customerProfilePath(code: string): string {
  return `/clientes/${encodeURIComponent(code)}`;
}

/** The order screen arrives in S2-08; until then this lands on the not-found page. */
export function newOrderPath(code: string): string {
  return `/pedidos/novo?cliente=${encodeURIComponent(code)}`;
}
