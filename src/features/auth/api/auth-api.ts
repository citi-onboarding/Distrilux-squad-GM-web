import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import type { AuthenticatedUser, LoginCredentials } from "../types/auth";
import { authUserResponseSchema, emptyResponseSchema } from "./auth-schemas";

export async function fetchCurrentUser(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<AuthenticatedUser | null> {
  try {
    const response = await client.request("/api/v1/auth/me", {
      method: "GET",
      schema: authUserResponseSchema,
      signal,
    });

    return response.user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }

    throw error;
  }
}

export async function loginWithCredentials(
  client: ApiClient,
  credentials: LoginCredentials,
): Promise<AuthenticatedUser> {
  const response = await client.request("/api/v1/auth/login", {
    method: "POST",
    body: credentials,
    schema: authUserResponseSchema,
  });

  return response.user;
}

export async function logoutSession(client: ApiClient): Promise<void> {
  await client.request("/api/v1/auth/logout", {
    method: "POST",
    schema: emptyResponseSchema,
  });
}
