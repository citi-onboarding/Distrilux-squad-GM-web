import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  contractListSchema,
  contractSchema,
  contractTriageSchema,
  type Contract,
  type ContractList,
  type ContractRegistration,
  type ContractTriage,
} from "./supply-contracts-schemas";

/** Every contract by notice deadline, and the alerts not yet handled. */
export async function fetchContracts(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<ContractList> {
  return client.request("/api/v1/contracts", {
    method: "GET",
    schema: contractListSchema,
    signal,
  });
}

/** Records who handled the notice alert of a contract. */
export async function markNoticeHandled(
  client: ApiClient,
  id: number,
): Promise<Contract> {
  return client.request(
    `/api/v1/contracts/${encodeURIComponent(String(id))}/notice-handled`,
    { method: "POST", schema: contractSchema },
  );
}

/** The triage of a contract document, read again for the manager's check. */
export async function fetchContractTriage(
  client: ApiClient,
  documentId: string,
  signal?: AbortSignal,
): Promise<ContractTriage> {
  return client.request(`/api/v1/documents/${encodeURIComponent(documentId)}`, {
    method: "GET",
    schema: contractTriageSchema,
    signal,
  });
}

/** Saves the contract the manager confirmed (RN-10). */
export async function registerContract(
  client: ApiClient,
  registration: ContractRegistration,
): Promise<Contract> {
  return client.request("/api/v1/contracts", {
    method: "POST",
    schema: contractSchema,
    body: registration,
  });
}
