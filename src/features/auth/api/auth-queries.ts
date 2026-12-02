import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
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
      await queryClient.cancelQueries({ queryKey: authQueryKeys.me() });
    },
  });
}
