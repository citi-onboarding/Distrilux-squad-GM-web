import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  customerCallSchema,
  customerCallsSchema,
  customerRiskSchema,
  riskListSchema,
  type CallResult,
  type CustomerCall,
  type CustomerRisk,
  type RiskList,
} from "./customer-risk-schemas";

export type RiskFilters = { carteira: string | null; segmento: string | null };

export type NewCall = { result: CallResult; note: string | null };

function customerPath(code: string, rest: "risk" | "calls"): string {
  return `/api/v1/customers/${encodeURIComponent(code)}/${rest}`;
}

/** The customers at risk; the API ignores the filters of a seller. */
export async function fetchRiskList(
  client: ApiClient,
  filters: RiskFilters,
  signal?: AbortSignal,
): Promise<RiskList> {
  return client.request("/api/v1/risk", {
    method: "GET",
    schema: riskListSchema,
    params: { vendedor: filters.carteira, segmento: filters.segmento },
    signal,
  });
}

export async function fetchCustomerRisk(
  client: ApiClient,
  code: string,
  signal?: AbortSignal,
): Promise<CustomerRisk> {
  return client.request(customerPath(code, "risk"), {
    method: "GET",
    schema: customerRiskSchema,
    signal,
  });
}

export async function fetchCustomerCalls(
  client: ApiClient,
  code: string,
  signal?: AbortSignal,
): Promise<CustomerCall[]> {
  const answer = await client.request(customerPath(code, "calls"), {
    method: "GET",
    schema: customerCallsSchema,
    signal,
  });
  return answer.calls;
}

/** Who called and when come from the session on the server. */
export async function recordCall(
  client: ApiClient,
  code: string,
  call: NewCall,
): Promise<CustomerCall> {
  return client.request(customerPath(code, "calls"), {
    method: "POST",
    schema: customerCallSchema,
    body: call,
  });
}
