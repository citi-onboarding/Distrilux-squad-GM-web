import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  fetchCustomerCalls,
  fetchCustomerRisk,
  fetchRiskList,
  recordCall,
  type NewCall,
  type RiskFilters,
} from "./customer-risk-api";

const RISK_STALE_MS = 30_000;

export const customerRiskQueryKeys = {
  list: (filters: RiskFilters) =>
    ["customer-risk", "list", filters.carteira, filters.segmento] as const,
  lists: ["customer-risk", "list"] as const,
  risk: (code: string) => ["customer-risk", "risk", code] as const,
  calls: (code: string) => ["customer-risk", "calls", code] as const,
};

export function useRiskListQuery(client: ApiClient, filters: RiskFilters) {
  return useQuery({
    queryKey: customerRiskQueryKeys.list(filters),
    queryFn: ({ signal }) => fetchRiskList(client, filters, signal),
    staleTime: RISK_STALE_MS,
    retry: false,
  });
}

export function useCustomerRiskQuery(client: ApiClient, code: string) {
  return useQuery({
    queryKey: customerRiskQueryKeys.risk(code),
    queryFn: ({ signal }) => fetchCustomerRisk(client, code, signal),
    staleTime: RISK_STALE_MS,
    retry: false,
  });
}

export function useCustomerCallsQuery(client: ApiClient, code: string) {
  return useQuery({
    queryKey: customerRiskQueryKeys.calls(code),
    queryFn: ({ signal }) => fetchCustomerCalls(client, code, signal),
    retry: false,
  });
}

/** Records a call; every risk list and that customer's calls are read again. */
export function useRecordCallMutation(client: ApiClient) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ code, call }: { code: string; call: NewCall }) =>
      recordCall(client, code, call),
    onSuccess: async (_call, { code }) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: customerRiskQueryKeys.lists,
        }),
        queryClient.invalidateQueries({
          queryKey: customerRiskQueryKeys.calls(code),
        }),
      ]);
    },
  });
}
