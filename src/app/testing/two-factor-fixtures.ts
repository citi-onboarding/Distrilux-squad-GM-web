import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse } from "msw";

/** The authenticator code every mocked verification accepts. */
export const TEST_CODE = "482917";

export const SIGN_IN_CHALLENGE = "sign-in-challenge-for-tests";

export const INVALID_CODE_MESSAGE = "Código inválido.";
export const CHALLENGE_ENDED_MESSAGE =
  "Sua verificação expirou. Entre com a senha de novo.";

/** The answer of a correct password (S3-02): a challenge, never a session. */
export function challengeBody(next: "enroll" | "verify" = "verify") {
  return {
    challenge: SIGN_IN_CHALLENGE,
    expiresAt: "2026-12-09T13:05:00.000Z",
    next,
  };
}

export function invalidCodeProblem() {
  return HttpResponse.json(
    {
      type: "https://distrilux.dev/problems/invalid-two-factor-code",
      title: "Unauthorized",
      status: 401,
      detail: INVALID_CODE_MESSAGE,
      message: INVALID_CODE_MESSAGE,
    },
    { status: 401 },
  );
}

export function challengeEndedProblem() {
  return HttpResponse.json(
    {
      type: "https://distrilux.dev/problems/sign-in-challenge-ended",
      title: "Unauthorized",
      status: 401,
      detail: CHALLENGE_ENDED_MESSAGE,
      message: CHALLENGE_ENDED_MESSAGE,
    },
    { status: 401 },
  );
}

/** Types the authenticator code on **Digite o código** and confirms. */
export async function enterCode(code = TEST_CODE) {
  const user = userEvent.setup();
  await user.type(
    await screen.findByRole("textbox", { name: /código de 6 dígitos/i }),
    code,
  );
  await user.click(screen.getByRole("button", { name: "Confirmar" }));
}
