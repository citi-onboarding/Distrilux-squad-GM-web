import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  latestHistoricalLoadSchema,
  type LatestHistoricalLoad,
} from "./historical-load-schemas";

/** The latest run of the historical load, or `run: null` before the first one. */
export async function fetchLatestHistoricalLoad(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<LatestHistoricalLoad> {
  return client.request("/api/v1/historical-load/runs/latest", {
    method: "GET",
    schema: latestHistoricalLoadSchema,
    signal,
  });
}
