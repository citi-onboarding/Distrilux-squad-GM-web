import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import type {
  AuthenticatedUser,
  EnrolledSession,
  InitialPasswordChangeInput,
  LoginChallenge,
  LoginCredentials,
  TwoFactorCode,
  TwoFactorSetup,
} from "../types/auth";
import {
  authUserResponseSchema,
  emptyResponseSchema,
  enrolledSessionSchema,
  loginChallengeSchema,
  twoFactorSetupSchema,
} from "./auth-schemas";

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

/** The password step: answers the sign-in challenge, never a session (S3-02). */
export function loginWithCredentials(
  client: ApiClient,
  credentials: LoginCredentials,
): Promise<LoginChallenge> {
  return client.request("/api/v1/auth/login", {
    method: "POST",
    body: credentials,
    schema: loginChallengeSchema,
  });
}

/** Replaces an administrator-generated initial password before 2FA (S3-15). */
export function changeInitialPassword(
  client: ApiClient,
  input: InitialPasswordChangeInput,
): Promise<LoginChallenge> {
  return client.request("/api/v1/auth/password/change", {
    method: "POST",
    body: input,
    schema: loginChallengeSchema,
  });
}

/** First access: the address for the QR code and the key to type. */
export function setupTwoFactor(
  client: ApiClient,
  challenge: string,
): Promise<TwoFactorSetup> {
  return client.request("/api/v1/auth/2fa/setup", {
    method: "POST",
    body: { challenge },
    schema: twoFactorSetupSchema,
  });
}

/** Confirms the enrollment with a code: opens the session and answers the recovery codes. */
export function confirmTwoFactor(
  client: ApiClient,
  input: { challenge: string; code: string },
): Promise<EnrolledSession> {
  return client.request("/api/v1/auth/2fa/confirm", {
    method: "POST",
    body: input,
    schema: enrolledSessionSchema,
  });
}

/** An authenticator code or a recovery code opens the session. */
export async function verifyTwoFactor(
  client: ApiClient,
  input: TwoFactorCode,
): Promise<AuthenticatedUser> {
  const response = await client.request("/api/v1/auth/2fa/verify", {
    method: "POST",
    body: input,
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
