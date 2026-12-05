import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  draftSchema,
  productPageSchema,
  type Draft,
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

/** Opens the customer's draft, or resumes the open one. */
export async function openDraft(
  client: ApiClient,
  customerCode: string,
  signal?: AbortSignal,
): Promise<Draft> {
  return client.request("/api/v1/orders", {
    method: "POST",
    schema: draftSchema,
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
    schema: draftSchema,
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
    schema: draftSchema,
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
    schema: draftSchema,
  });
}
