import type { ReactNode } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { ApiClientContext } from "./api-client";

export type ApiClientProviderProps = {
  client: ApiClient;
  children: ReactNode;
};

export function ApiClientProvider({
  client,
  children,
}: ApiClientProviderProps) {
  return (
    <ApiClientContext.Provider value={client}>
      {children}
    </ApiClientContext.Provider>
  );
}
