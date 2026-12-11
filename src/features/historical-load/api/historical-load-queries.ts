import { useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { fetchLatestHistoricalLoad } from "./historical-load-api";

export const historicalLoadQueryKeys = {
  latest: ["historical-load", "latest"] as const,
};

export function useLatestHistoricalLoadQuery(client: ApiClient) {
  return useQuery({
    queryKey: historicalLoadQueryKeys.latest,
    queryFn: ({ signal }) => fetchLatestHistoricalLoad(client, signal),
    retry: false,
  });
}
