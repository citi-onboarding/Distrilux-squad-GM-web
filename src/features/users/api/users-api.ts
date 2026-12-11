import type { ApiClient } from "@/shared/lib/api/create-client";

import type {
  CreateUserInput,
  CreateUserResponse,
  ResetUserTwoFactorResponse,
  UpdateUserInput,
  UpdateUserResponse,
  UsersListResponse,
} from "../types/user";
import {
  createUserResponseSchema,
  resetUserTwoFactorResponseSchema,
  updateUserResponseSchema,
  usersListResponseSchema,
} from "./users-schemas";

export function fetchUsers(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<UsersListResponse> {
  return client.request("/api/v1/users", {
    method: "GET",
    schema: usersListResponseSchema,
    signal,
  });
}

export function createUser(
  client: ApiClient,
  input: CreateUserInput,
): Promise<CreateUserResponse> {
  return client.request("/api/v1/users", {
    method: "POST",
    body: input,
    schema: createUserResponseSchema,
  });
}

export function updateUser(
  client: ApiClient,
  { id, ...patch }: UpdateUserInput,
): Promise<UpdateUserResponse> {
  return client.request(`/api/v1/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: patch,
    schema: updateUserResponseSchema,
  });
}

export function resetUserTwoFactor(
  client: ApiClient,
  userId: string,
): Promise<ResetUserTwoFactorResponse> {
  return client.request(
    `/api/v1/users/${encodeURIComponent(userId)}/2fa/reset`,
    {
      method: "POST",
      schema: resetUserTwoFactorResponseSchema,
    },
  );
}
