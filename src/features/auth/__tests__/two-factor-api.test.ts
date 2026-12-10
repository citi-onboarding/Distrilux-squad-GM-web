import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import {
  confirmTwoFactor,
  loginWithCredentials,
  setupTwoFactor,
  verifyTwoFactor,
} from "../api/auth-api";
import { twoFactorFailure } from "../lib/two-factor-failure";

const API_BASE_URL = "http://localhost:3001";
const CHALLENGE = "Bv8yXqA2bC3dE4fG5hI6jK7lM8nO9pQ0rS1tU2vW3xY";

const USER = {
  id: "00000000-0000-4000-8000-000000000030",
  nome: "Lucas Moura",
  email: "lucas.moura@distrilux.dev",
  papel: "ADMINISTRADOR" as const,
  vendedorErp: null,
};

const RECOVERY_CODES = Array.from(
  { length: 10 },
  (_, index) => `ABCD${String(index)}-EFGH${String(index)}`,
);

function client() {
  return createApiClient({ baseUrl: API_BASE_URL, credentials: "include" });
}

function problem(status: number, type: string, detail: string) {
  return HttpResponse.json(
    {
      type: `https://distrilux.dev/problems/${type}`,
      title: status === 409 ? "Conflict" : "Unauthorized",
      status,
      detail,
      message: detail,
    },
    { status },
  );
}

describe("two-factor API reading", () => {
  it("reads the enrollment challenge from the login", async () => {
    server.use(
      http.post(`${API_BASE_URL}/api/v1/auth/login`, () =>
        HttpResponse.json({
          challenge: CHALLENGE,
          expiresAt: "2026-12-09T13:05:00.000Z",
          next: "enroll",
        }),
      ),
    );

    await expect(
      loginWithCredentials(client(), {
        email: USER.email,
        password: "DistriluxDev#2026",
      }),
    ).resolves.toEqual({
      challenge: CHALLENGE,
      expiresAt: "2026-12-09T13:05:00.000Z",
      next: "enroll",
    });
  });

  it("refuses a login answer that is not a challenge", async () => {
    server.use(
      http.post(`${API_BASE_URL}/api/v1/auth/login`, () =>
        HttpResponse.json({ user: USER }),
      ),
    );

    await expect(
      loginWithCredentials(client(), {
        email: USER.email,
        password: "DistriluxDev#2026",
      }),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it("sends the challenge to the setup and reads the address and the key", async () => {
    let received: unknown;
    server.use(
      http.post(
        `${API_BASE_URL}/api/v1/auth/2fa/setup`,
        async ({ request }) => {
          received = await request.json();
          return HttpResponse.json({
            otpauthUri: `otpauth://totp/DistriLux:${USER.email}?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=DistriLux`,
            secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP",
          });
        },
      ),
    );

    await expect(setupTwoFactor(client(), CHALLENGE)).resolves.toEqual({
      otpauthUri: `otpauth://totp/DistriLux:${USER.email}?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=DistriLux`,
      secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP",
    });
    expect(received).toEqual({ challenge: CHALLENGE });
  });

  it("refuses a setup address that is not otpauth", async () => {
    server.use(
      http.post(`${API_BASE_URL}/api/v1/auth/2fa/setup`, () =>
        HttpResponse.json({
          otpauthUri: "https://example.com/qr",
          secret: "JBSWY3DPEHPK3PXP",
        }),
      ),
    );

    await expect(setupTwoFactor(client(), CHALLENGE)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("confirms the enrollment with the code and reads the user and the 10 recovery codes", async () => {
    let received: unknown;
    server.use(
      http.post(
        `${API_BASE_URL}/api/v1/auth/2fa/confirm`,
        async ({ request }) => {
          received = await request.json();
          return HttpResponse.json({
            user: USER,
            recoveryCodes: RECOVERY_CODES,
          });
        },
      ),
    );

    await expect(
      confirmTwoFactor(client(), { challenge: CHALLENGE, code: "482917" }),
    ).resolves.toEqual({ user: USER, recoveryCodes: RECOVERY_CODES });
    expect(received).toEqual({ challenge: CHALLENGE, code: "482917" });
  });

  it("refuses a confirmation without exactly 10 recovery codes", async () => {
    server.use(
      http.post(`${API_BASE_URL}/api/v1/auth/2fa/confirm`, () =>
        HttpResponse.json({
          user: USER,
          recoveryCodes: RECOVERY_CODES.slice(0, 9),
        }),
      ),
    );

    await expect(
      confirmTwoFactor(client(), { challenge: CHALLENGE, code: "482917" }),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it("verifies an app code and a recovery code and reads the user", async () => {
    const received: unknown[] = [];
    server.use(
      http.post(
        `${API_BASE_URL}/api/v1/auth/2fa/verify`,
        async ({ request }) => {
          received.push(await request.json());
          return HttpResponse.json({ user: USER });
        },
      ),
    );

    await expect(
      verifyTwoFactor(client(), { challenge: CHALLENGE, code: "482917" }),
    ).resolves.toEqual(USER);
    await expect(
      verifyTwoFactor(client(), {
        challenge: CHALLENGE,
        recoveryCode: "abcde-fgh23",
      }),
    ).resolves.toEqual(USER);
    expect(received).toEqual([
      { challenge: CHALLENGE, code: "482917" },
      { challenge: CHALLENGE, recoveryCode: "abcde-fgh23" },
    ]);
  });
});

describe("twoFactorFailure", () => {
  async function failureOf(response: () => Response) {
    server.use(http.post(`${API_BASE_URL}/api/v1/auth/2fa/verify`, response));
    try {
      await verifyTwoFactor(client(), { challenge: CHALLENGE, code: "000000" });
    } catch (error) {
      return twoFactorFailure(error);
    }
    throw new Error("Expected the verification to fail");
  }

  it("reads a wrong code", async () => {
    await expect(
      failureOf(() =>
        problem(401, "invalid-two-factor-code", "Código inválido."),
      ),
    ).resolves.toBe("invalid-code");
  });

  it("reads an ended challenge, and any other 401, as ended", async () => {
    await expect(
      failureOf(() =>
        problem(
          401,
          "sign-in-challenge-ended",
          "Sua verificação expirou. Entre com a senha de novo.",
        ),
      ),
    ).resolves.toBe("challenge-ended");
    await expect(
      failureOf(() => problem(401, "unauthenticated", "Outro texto.")),
    ).resolves.toBe("challenge-ended");
  });

  it("reads a wrong step", async () => {
    await expect(
      failureOf(() =>
        problem(
          409,
          "sign-in-wrong-step",
          "Cadastre o app autenticador antes de digitar o código.",
        ),
      ),
    ).resolves.toBe("wrong-step");
  });

  it("reads anything else as unavailable", async () => {
    await expect(
      failureOf(() => HttpResponse.json({}, { status: 500 })),
    ).resolves.toBe("unavailable");
    await expect(failureOf(() => HttpResponse.error())).resolves.toBe(
      "unavailable",
    );
    expect(twoFactorFailure(new Error("x"))).toBe("unavailable");
    expect(
      twoFactorFailure(
        new ApiError("bad", { status: 400, url: "x", body: undefined }),
      ),
    ).toBe("unavailable");
  });
});
