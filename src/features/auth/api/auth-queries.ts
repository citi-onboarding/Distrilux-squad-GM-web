import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import type { AuthenticatedUser, LoginCredentials } from "../types/auth";
import {
  fetchCurrentUser,
  loginWithCredentials,
  logoutSession,
} from "./auth-api";

export const authQueryKeys = {
  all: ["auth"] as const,
  me: () => ["auth", "me"] as const,
};

/**
 * Removes every cached query but the signed-in user's, so the next person on
 * this browser never sees data loaded in another session (RN-08).
 */
export function forgetPreviousSessionData(queryClient: QueryClient) {
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== authQueryKeys.all[0],
  });
}

export function currentUserQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: authQueryKeys.me(),
    queryFn: ({ signal }) => fetchCurrentUser(client, signal),
    retry: false,
    staleTime: 60_000,
  });
}

export function useCurrentUserQuery(client: ApiClient) {
  return useQuery(currentUserQueryOptions(client));
}

export function useLoginMutation(client: ApiClient) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (credentials: LoginCredentials) =>
      loginWithCredentials(client, credentials),
    onSuccess: (user: AuthenticatedUser) => {
      forgetPreviousSessionData(queryClient);
      queryClient.setQueryData(authQueryKeys.me(), user);
    },
  });
}

export function useLogoutMutation(client: ApiClient) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        await logoutSession(client);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return;
        }
        throw error;
      }
    },
    onSuccess: async () => {
      queryClient.setQueryData(authQueryKeys.me(), null);
      forgetPreviousSessionData(queryClient);
      await queryClient.cancelQueries({ queryKey: authQueryKeys.me() });
    },
  });
}
