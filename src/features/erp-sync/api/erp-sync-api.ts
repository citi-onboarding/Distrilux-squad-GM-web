import type { ApiClient } from "@/shared/lib/api/create-client";

import type { ErpSyncRun, ErpSyncStatus } from "../types/erp-sync";
import {
  erpSyncRunsResponseSchema,
  erpSyncStatusSchema,
} from "./erp-sync-schemas";

export async function fetchErpSyncStatus(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<ErpSyncStatus> {
  return client.request("/api/v1/erp-sync/status", {
    method: "GET",
    schema: erpSyncStatusSchema,
    signal,
  });
}

/** Today's runs, most recent first; administrators only. */
export async function fetchErpSyncRuns(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<ErpSyncRun[]> {
  const response = await client.request("/api/v1/erp-sync/runs", {
    method: "GET",
    schema: erpSyncRunsResponseSchema,
    signal,
  });

  return response.runs;
}
