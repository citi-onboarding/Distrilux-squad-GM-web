import type { QueryClient } from "@tanstack/react-query";
import { createContext, useContext } from "react";

import {
  authQueryKeys,
  forgetPreviousSessionData,
} from "@/features/auth/api/auth-queries";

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

/**
 * The application's client: a 401 on any portal request means the session
 * ended (`pta-api` ADR-0001), so the cached user and the session's data are
 * cleared and the protected routes send the user to sign-in, keeping the
 * screen. A 401 of the sign-in
 * itself and of `/me` is handled by their own queries.
 */
export function createPortalApiClient(
  queryClient: QueryClient,
  config: AppApiClientConfig = {},
): ApiClient {
  return createAppApiClient({
    ...config,
    onUnauthorized: (response) => {
      if (
        !response.url.includes("/api/v1/auth/login") &&
        !response.url.includes("/api/v1/auth/me")
      ) {
        queryClient.setQueryData(authQueryKeys.me(), null);
        forgetPreviousSessionData(queryClient);
      }
    },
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
