import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import type {
  AuthenticatedUser,
  InitialPasswordChangeInput,
  LoginCredentials,
  TwoFactorCode,
} from "../types/auth";
import {
  changeInitialPassword,
  confirmTwoFactor,
  fetchCurrentUser,
  loginWithCredentials,
  logoutSession,
  setupTwoFactor,
  verifyTwoFactor,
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
  // The password answers a challenge: the session starts at the second factor.
  // `gcTime: 0` drops the password and the challenge once the screen closes.
  return useMutation({
    mutationFn: (credentials: LoginCredentials) =>
      loginWithCredentials(client, credentials),
    gcTime: 0,
  });
}

/** Replaces the one-time initial password; `gcTime: 0` drops passwords and challenges immediately. */
export function useChangeInitialPasswordMutation(client: ApiClient) {
  return useMutation({
    mutationFn: (input: InitialPasswordChangeInput) =>
      changeInitialPassword(client, input),
    retry: false,
    gcTime: 0,
  });
}

/** Puts the signed-in user in the cache, forgetting the previous session's data. */
export function startSession(
  queryClient: QueryClient,
  user: AuthenticatedUser,
) {
  forgetPreviousSessionData(queryClient);
  queryClient.setQueryData(authQueryKeys.me(), user);
}

/** The second factor of a later sign-in: the session starts here (S3-02). */
export function useVerifyTwoFactorMutation(client: ApiClient) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: TwoFactorCode) => verifyTwoFactor(client, input),
    gcTime: 0,
    onSuccess: (user) => {
      startSession(queryClient, user);
    },
  });
}

/**
 * The key of the first access, asked from the password's answer (an event,
 * never an effect). Each call makes a new key, so there is no retry; the key
 * leaves the mutation cache once the sign-in screen closes.
 */
export function useTwoFactorSetupMutation(client: ApiClient) {
  return useMutation({
    mutationFn: (challenge: string) => setupTwoFactor(client, challenge),
    retry: false,
    gcTime: 0,
  });
}

/**
 * Confirms the enrollment. The user goes to the cache only after the recovery
 * codes were kept (see `startSession`), so the portal does not open before.
 */
export function useConfirmTwoFactorMutation(client: ApiClient) {
  return useMutation({
    mutationFn: (input: { challenge: string; code: string }) =>
      confirmTwoFactor(client, input),
    // The recovery codes leave the mutation cache once the screen closes.
    gcTime: 0,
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
