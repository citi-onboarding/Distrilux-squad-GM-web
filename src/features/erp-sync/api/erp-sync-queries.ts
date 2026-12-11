import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import type { ErpSyncRun } from "../types/erp-sync";
import {
  fetchErpSyncRuns,
  fetchErpSyncStatus,
  triggerManualErpSync,
} from "./erp-sync-api";
import {
  COOLDOWN_PROBLEM_TYPE,
  triggerErpSyncProblemSchema,
} from "./erp-sync-schemas";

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

function shouldRefreshRunsAfterFailure(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  if (error.status === 409) return false;
  if (error.status === 429) {
    const parsed = triggerErpSyncProblemSchema.safeParse(error.body);
    return !(parsed.success && parsed.data.type === COOLDOWN_PROBLEM_TYPE);
  }
  return true;
}

export function useTriggerManualErpSyncMutation(client: ApiClient) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => triggerManualErpSync(client),
    retry: false,
    onSuccess: (data) => {
      queryClient.setQueryData(erpSyncQueryKeys.status(), data.status);
      queryClient.setQueryData<ErpSyncRun[]>(
        erpSyncQueryKeys.runs(),
        (previous) => [
          data.run,
          ...(previous ?? []).filter((entry) => entry.id !== data.run.id),
        ],
      );
      void queryClient.invalidateQueries({ queryKey: erpSyncQueryKeys.runs() });
    },
    onError: (error) => {
      // Keep the previously cached status timestamp untouched; reload today's runs
      // when the backend may have recorded a failed attempt.
      if (shouldRefreshRunsAfterFailure(error)) {
        void queryClient.invalidateQueries({
          queryKey: erpSyncQueryKeys.runs(),
        });
      }
    },
  });
}
