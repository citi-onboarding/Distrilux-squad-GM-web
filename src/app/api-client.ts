import { createContext, useContext } from "react";

import { createBrowserApiClient } from "@/shared/lib/api/client";
import type {
  ApiClient,
  ApiClientConfig,
} from "@/shared/lib/api/create-client";

type AppApiClientConfig = Omit<ApiClientConfig, "baseUrl"> & {
  baseUrl?: string;
};

export function createAppApiClient(config: AppApiClientConfig = {}): ApiClient {
  return createBrowserApiClient({
    ...config,
    credentials: config.credentials ?? "include",
  });
}

export const ApiClientContext = createContext<ApiClient | null>(null);

export function useApiClient(): ApiClient {
  const client = useContext(ApiClientContext);
  if (!client) {
    throw new Error("useApiClient must be used inside ApiClientProvider.");
  }

  return client;
}
