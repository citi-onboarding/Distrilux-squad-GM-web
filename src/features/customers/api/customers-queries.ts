import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import {
  fetchCustomerProfile,
  fetchCustomers,
  refreshCustomerProfile,
  type CustomerSearch,
} from "./customers-api";

// Same rhythm as the ERP status: at most one request a minute per screen, no
// timer, and no immediate retry (a 403 or 404 will not change by retrying).
const MIN_REFRESH_GAP_MS = 60_000;

export const customerQueryKeys = {
  all: ["customers"] as const,
  lists: () => ["customers", "list"] as const,
  list: (search: CustomerSearch) => ["customers", "list", search] as const,
  profile: (code: string) => ["customers", "profile", code] as const,
};

export function customersQueryOptions(
  client: ApiClient,
  search: CustomerSearch,
) {
  return queryOptions({
    queryKey: customerQueryKeys.list(search),
    queryFn: ({ signal }) => fetchCustomers(client, search, signal),
    staleTime: MIN_REFRESH_GAP_MS,
    retry: false,
  });
}

export function customerProfileQueryOptions(client: ApiClient, code: string) {
  return queryOptions({
    queryKey: customerQueryKeys.profile(code),
    queryFn: ({ signal }) => fetchCustomerProfile(client, code, signal),
    staleTime: MIN_REFRESH_GAP_MS,
    retry: false,
  });
}

export function useCustomersQuery(client: ApiClient, search: CustomerSearch) {
  return useQuery(customersQueryOptions(client, search));
}

export function useCustomerProfileQuery(client: ApiClient, code: string) {
  return useQuery(customerProfileQueryOptions(client, code));
}

export function useRefreshCustomerProfileMutation(
  client: ApiClient,
  code: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => refreshCustomerProfile(client, code),
    retry: false,
    onSuccess: (profile) => {
      queryClient.setQueryData(customerQueryKeys.profile(code), profile);
      void queryClient.invalidateQueries({
        queryKey: customerQueryKeys.lists(),
      });
    },
    onError: (error) => {
      // Remove cached profile immediately when the customer moved to another seller's portfolio.
      if (error instanceof ApiError && error.status === 403) {
        queryClient.removeQueries({
          queryKey: customerQueryKeys.profile(code),
        });
        void queryClient.invalidateQueries({
          queryKey: customerQueryKeys.lists(),
        });
      }
    },
  });
}
