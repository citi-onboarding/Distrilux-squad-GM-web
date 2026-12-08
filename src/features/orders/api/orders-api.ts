import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  orderHistorySchema,
  orderListSchema,
  orderSchema,
  productPageSchema,
  type Draft,
  type OrderHistory,
  type OrderList,
  type OrderStatus,
  type ProductPage,
} from "./orders-schemas";

export type AddItemBody =
  | { productCode: string; quantity: number }
  | { productCode: string; meters: number };

export type ChangeItemBody = { quantity: number };

function itemPath(orderId: number, productCode?: string): string {
  const base = `/api/v1/orders/${String(orderId)}/items`;
  return productCode === undefined
    ? base
    : `${base}/${encodeURIComponent(productCode)}`;
}

export async function fetchProducts(
  client: ApiClient,
  q: string,
  signal?: AbortSignal,
): Promise<ProductPage> {
  return client.request("/api/v1/products", {
    method: "GET",
    schema: productPageSchema,
    params: { q },
    signal,
  });
}

/** Opens a draft for the customer, or answers the open order in any status but ENVIADO. */
export async function openDraft(
  client: ApiClient,
  customerCode: string,
  signal?: AbortSignal,
): Promise<Draft> {
  return client.request("/api/v1/orders", {
    method: "POST",
    schema: orderSchema,
    body: { customerCode },
    signal,
  });
}

export async function addItem(
  client: ApiClient,
  orderId: number,
  body: AddItemBody,
): Promise<Draft> {
  return client.request(itemPath(orderId), {
    method: "POST",
    schema: orderSchema,
    body,
  });
}

export async function changeItem(
  client: ApiClient,
  orderId: number,
  productCode: string,
  body: ChangeItemBody,
): Promise<Draft> {
  return client.request(itemPath(orderId, productCode), {
    method: "PATCH",
    schema: orderSchema,
    body,
  });
}

export async function removeItem(
  client: ApiClient,
  orderId: number,
  productCode: string,
): Promise<Draft> {
  return client.request(itemPath(orderId, productCode), {
    method: "DELETE",
    schema: orderSchema,
  });
}

function orderPath(orderId: number, action: "submit" | "reopen"): string {
  return `/api/v1/orders/${String(orderId)}/${action}`;
}

/** Sends the order to the ERP with the total the seller saw (RN-05). */
export async function submitOrder(
  client: ApiClient,
  orderId: number,
  confirmedTotalCents: number,
): Promise<Draft> {
  return client.request(orderPath(orderId, "submit"), {
    method: "POST",
    schema: orderSchema,
    body: { confirmedTotalCents },
  });
}

/** Reopens an order blocked by credit as a draft. */
export async function reopenOrder(
  client: ApiClient,
  orderId: number,
): Promise<Draft> {
  return client.request(orderPath(orderId, "reopen"), {
    method: "POST",
    schema: orderSchema,
  });
}

/** The filters and page of the order list, as kept in the address. */
export type OrderListFilters = {
  busca: string;
  status: OrderStatus | null;
  vendedor: string;
  pagina: number;
};

/** Lists the orders the user may see; the portfolio is decided by the API (RN-08). */
export async function fetchOrders(
  client: ApiClient,
  filters: OrderListFilters,
  signal?: AbortSignal,
): Promise<OrderList> {
  return client.request("/api/v1/orders", {
    method: "GET",
    schema: orderListSchema,
    params: {
      q: filters.busca || null,
      status: filters.status,
      vendedor: filters.vendedor || null,
      page: filters.pagina,
    },
    signal,
  });
}

/** Reads one order by its id, in any status. */
export async function fetchOrder(
  client: ApiClient,
  orderId: number,
  signal?: AbortSignal,
): Promise<Draft> {
  return client.request(`/api/v1/orders/${String(orderId)}`, {
    method: "GET",
    schema: orderSchema,
    signal,
  });
}

/** Reads the status changes of an order, oldest first. */
export async function fetchOrderHistory(
  client: ApiClient,
  orderId: number,
  signal?: AbortSignal,
): Promise<OrderHistory> {
  return client.request(`/api/v1/orders/${String(orderId)}/history`, {
    method: "GET",
    schema: orderHistorySchema,
    signal,
  });
}
