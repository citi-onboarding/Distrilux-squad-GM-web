import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { RouterProvider } from "react-router-dom";

import { authQueryKeys } from "@/features/auth/api/auth-queries";
import { createQueryClient } from "@/shared/lib/query/create-query-client";

import { createAppApiClient } from "./api-client";
import { ApiClientProvider } from "./api-client-provider";
import { router } from "./router";

export function AppProviders() {
  const [queryClient] = useState(createQueryClient);
  const [apiClient] = useState(() =>
    createAppApiClient({
      onUnauthorized: (response) => {
        if (
          !response.url.includes("/api/v1/auth/login") &&
          !response.url.includes("/api/v1/auth/me")
        ) {
          queryClient.setQueryData(authQueryKeys.me(), null);
        }
      },
    }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={apiClient}>
        <RouterProvider router={router} />
      </ApiClientProvider>
      {import.meta.env.DEV ? (
        <ReactQueryDevtools initialIsOpen={false} />
      ) : null}
    </QueryClientProvider>
  );
}
