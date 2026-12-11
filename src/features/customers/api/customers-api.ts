import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  customerPageSchema,
  customerProfileSchema,
  type CustomerPage,
  type CustomerProfile,
} from "./customers-schemas";

/** The longest search text `GET /api/v1/customers` accepts. */
export const CUSTOMER_SEARCH_MAX_LENGTH = 100;

export type CustomerSearch = {
  /** Name, code, or CNPJ; empty lists every customer the user may see. */
  busca: string;
  pagina: number;
};

export async function fetchCustomers(
  client: ApiClient,
  { busca, pagina }: CustomerSearch,
  signal?: AbortSignal,
): Promise<CustomerPage> {
  return client.request("/api/v1/customers", {
    method: "GET",
    schema: customerPageSchema,
    params: { q: busca === "" ? undefined : busca, page: pagina },
    signal,
  });
}

export async function fetchCustomerProfile(
  client: ApiClient,
  code: string,
  signal?: AbortSignal,
): Promise<CustomerProfile> {
  return client.request(`/api/v1/customers/${encodeURIComponent(code)}`, {
    method: "GET",
    schema: customerProfileSchema,
    signal,
  });
}

/** Fetches the latest customer and receivable values on demand from the ERP. */
export async function refreshCustomerProfile(
  client: ApiClient,
  code: string,
): Promise<CustomerProfile> {
  return client.request(
    `/api/v1/customers/${encodeURIComponent(code)}/refresh`,
    {
      method: "POST",
      schema: customerProfileSchema,
    },
  );
}
