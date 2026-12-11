import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  fetchContracts,
  fetchContractTriage,
  markNoticeHandled,
  registerContract,
} from "./supply-contracts-api";
import type { ContractRegistration } from "./supply-contracts-schemas";

export const supplyContractsQueryKeys = {
  list: ["supply-contracts", "list"] as const,
  triage: (documentId: string) =>
    ["supply-contracts", "triage", documentId] as const,
};

export function useContractsQuery(client: ApiClient) {
  return useQuery({
    queryKey: supplyContractsQueryKeys.list,
    queryFn: ({ signal }) => fetchContracts(client, signal),
    staleTime: 30_000,
    retry: false,
  });
}

/** Marks an alert as handled; the list is read again. */
export function useMarkNoticeHandledMutation(client: ApiClient) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => markNoticeHandled(client, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: supplyContractsQueryKeys.list,
      });
    },
  });
}

export function useContractTriageQuery(client: ApiClient, documentId: string) {
  return useQuery({
    queryKey: supplyContractsQueryKeys.triage(documentId),
    queryFn: ({ signal }) => fetchContractTriage(client, documentId, signal),
    retry: false,
  });
}

/** Saves the confirmed contract; the list and the triage are read again. */
export function useRegisterContractMutation(client: ApiClient) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (registration: ContractRegistration) =>
      registerContract(client, registration),
    onSuccess: async (_contract, registration) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: supplyContractsQueryKeys.list,
        }),
        queryClient.invalidateQueries({
          queryKey: supplyContractsQueryKeys.triage(registration.documentId),
        }),
      ]);
    },
  });
}
