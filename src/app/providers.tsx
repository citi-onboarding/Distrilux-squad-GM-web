import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { RouterProvider } from "react-router-dom";

import { env } from "@/shared/lib/env/env";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { EnvironmentStrip } from "@/shared/ui/environment-strip";

import { createPortalApiClient } from "./api-client";
import { ApiClientProvider } from "./api-client-provider";
import { router } from "./router";

export function AppProviders() {
  const [queryClient] = useState(createQueryClient);
  const [apiClient] = useState(() => createPortalApiClient(queryClient));

  return (
    <QueryClientProvider client={queryClient}>
      <EnvironmentStrip environment={env.VITE_APP_ENVIRONMENT} />
      <ApiClientProvider client={apiClient}>
        <RouterProvider router={router} />
      </ApiClientProvider>
      {import.meta.env.DEV ? (
        <ReactQueryDevtools initialIsOpen={false} />
      ) : null}
    </QueryClientProvider>
  );
}
