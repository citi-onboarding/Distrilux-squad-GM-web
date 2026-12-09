import { ApiError } from "@/shared/lib/api/errors";

/**
 * Why a second-factor step failed: `invalid-code` (try again),
 * `challenge-ended` (back to the password), `wrong-step` (the account changed
 * between steps), or `unavailable` (network or server).
 */
export type TwoFactorFailure =
  "invalid-code" | "challenge-ended" | "wrong-step" | "unavailable";

const INVALID_CODE_TYPE = "/problems/invalid-two-factor-code";

function problemType(body: unknown): string | null {
  if (body && typeof body === "object" && "type" in body) {
    const { type } = body;
    return typeof type === "string" ? type : null;
  }
  return null;
}

/** Reads the problem type, never the server's text. */
export function twoFactorFailure(error: unknown): TwoFactorFailure {
  if (!(error instanceof ApiError)) return "unavailable";
  if (error.status === 409) return "wrong-step";
  if (error.status !== 401) return "unavailable";
  return problemType(error.body)?.endsWith(INVALID_CODE_TYPE)
    ? "invalid-code"
    : "challenge-ended";
}
