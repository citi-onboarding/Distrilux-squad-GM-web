import { queryOptions, useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { fetchErpSyncRuns, fetchErpSyncStatus } from "./erp-sync-api";

// At most one request a minute, and only when a screen opens or the tab
// regains focus. No refresh timer: pta-api sessions slide on every
// authenticated request (ADR-0001), so a timer would keep idle sessions alive.
const MIN_REFRESH_GAP_MS = 60_000;

export const erpSyncQueryKeys = {
  all: ["erp-sync"] as const,
  status: () => ["erp-sync", "status"] as const,
  runs: () => ["erp-sync", "runs"] as const,
};

// No immediate retry: a failed request waits for the next screen or focus, so
// a broken status never blocks or delays the screen.
export function erpSyncStatusQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: erpSyncQueryKeys.status(),
    queryFn: ({ signal }) => fetchErpSyncStatus(client, signal),
    staleTime: MIN_REFRESH_GAP_MS,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    retry: false,
  });
}

export function erpSyncRunsQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: erpSyncQueryKeys.runs(),
    queryFn: ({ signal }) => fetchErpSyncRuns(client, signal),
    staleTime: MIN_REFRESH_GAP_MS,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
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
