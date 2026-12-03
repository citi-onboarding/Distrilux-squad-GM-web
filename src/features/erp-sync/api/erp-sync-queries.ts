import { queryOptions, useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { fetchErpSyncRuns, fetchErpSyncStatus } from "./erp-sync-api";

const REFRESH_INTERVAL_MS = 60_000;

export const erpSyncQueryKeys = {
  all: ["erp-sync"] as const,
  status: () => ["erp-sync", "status"] as const,
  runs: () => ["erp-sync", "runs"] as const,
};

// No immediate retry: a failed request waits for the next refresh, so a broken
// status never blocks or delays the screen.
export function erpSyncStatusQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: erpSyncQueryKeys.status(),
    queryFn: ({ signal }) => fetchErpSyncStatus(client, signal),
    refetchInterval: REFRESH_INTERVAL_MS,
    staleTime: REFRESH_INTERVAL_MS,
    retry: false,
  });
}

export function erpSyncRunsQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: erpSyncQueryKeys.runs(),
    queryFn: ({ signal }) => fetchErpSyncRuns(client, signal),
    refetchInterval: REFRESH_INTERVAL_MS,
    staleTime: REFRESH_INTERVAL_MS,
    retry: false,
  });
}

export function useErpSyncStatusQuery(
  client: ApiClient,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({ ...erpSyncStatusQueryOptions(client), enabled });
}

export function useErpSyncRunsQuery(client: ApiClient) {
  return useQuery(erpSyncRunsQueryOptions(client));
}
