import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import type { CreateUserInput, UpdateUserInput } from "../types/user";
import {
  createUser,
  fetchUsers,
  resetUserTwoFactor,
  updateUser,
} from "./users-api";

export const usersQueryKeys = {
  all: ["users"] as const,
  list: () => ["users", "list"] as const,
};

export function useUsersQuery(client: ApiClient) {
  return useQuery({
    queryKey: usersQueryKeys.list(),
    queryFn: ({ signal }) => fetchUsers(client, signal),
    retry: false,
  });
}

export function useCreateUserMutation(client: ApiClient) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateUserInput) => createUser(client, input),
    // Drops the one-time generated initial password from cache immediately.
    gcTime: 0,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: usersQueryKeys.list() });
    },
  });
}

export function useUpdateUserMutation(client: ApiClient) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateUserInput) => updateUser(client, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: usersQueryKeys.list() });
    },
  });
}

export function useResetUserTwoFactorMutation(client: ApiClient) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => resetUserTwoFactor(client, userId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: usersQueryKeys.list() });
    },
  });
}
