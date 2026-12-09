import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { createPortalApiClient } from "./api-client";
import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";
import { customerListBody } from "./testing/customer-fixtures";
import {
  API_BASE_URL,
  FRESH_SYNC_STATUS,
  TEST_USERS,
} from "./testing/portal-fixtures";
import {
  CHALLENGE_ENDED_MESSAGE,
  challengeBody,
  challengeEndedProblem,
  enterCode,
  INVALID_CODE_MESSAGE,
  invalidCodeProblem,
  SIGN_IN_CHALLENGE,
  TEST_CODE,
} from "./testing/two-factor-fixtures";

const PASSWORD = "DistriluxDev#2026";
const SELLER = TEST_USERS.VENDEDOR;
const RECOVERY_CODE = "ABCDE-FGH23";

const UNAUTHORIZED = {
  status: 401,
  title: "Unauthorized",
  detail: "Sessão ausente ou inválida.",
  message: "Sessão ausente ou inválida.",
};

type VerifyAnswer = (body: {
  challenge?: string;
  code?: string;
  recoveryCode?: string;
}) => Response | undefined;

/**
 * A fake API where Patrícia's password answers a `verify` challenge.
 * `verifyAnswer` overrides the answer of `/2fa/verify`; by default the test
 * code and the recovery code open the session.
 */
function setupSignIn(verifyAnswer?: VerifyAnswer) {
  const state = {
    user: null as AuthenticatedUser | null,
    verifyBodies: [] as unknown[],
  };

  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      state.user
        ? HttpResponse.json({ user: state.user })
        : HttpResponse.json(UNAUTHORIZED, { status: 401 }),
    ),
    http.post(`${API_BASE_URL}/api/v1/auth/login`, async ({ request }) => {
      const body = (await request.json()) as { password?: string };
      return body.password === PASSWORD
        ? HttpResponse.json(challengeBody("verify"))
        : HttpResponse.json(
            { ...UNAUTHORIZED, detail: "E-mail ou senha incorretos" },
            { status: 401 },
          );
    }),
    http.post(`${API_BASE_URL}/api/v1/auth/2fa/verify`, async ({ request }) => {
      const body = (await request.json()) as {
        challenge?: string;
        code?: string;
        recoveryCode?: string;
      };
      state.verifyBodies.push(body);
      const override = verifyAnswer?.(body);
      if (override) return override;
      if (body.code === TEST_CODE || body.recoveryCode === RECOVERY_CODE) {
        state.user = SELLER;
        return HttpResponse.json({ user: SELLER });
      }
      return invalidCodeProblem();
    }),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json(FRESH_SYNC_STATUS),
    ),
    http.get(`${API_BASE_URL}/api/v1/customers`, () =>
      HttpResponse.json(customerListBody({ customers: [] })),
    ),
  );

  return state;
}

function renderAppAt(initialPath: string) {
  const queryClient = createQueryClient();
  const apiClient = createPortalApiClient(queryClient, {
    baseUrl: API_BASE_URL,
  });
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] });

  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={apiClient}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );

  return { router };
}

async function passwordStep() {
  const user = userEvent.setup();
  await user.type(
    await screen.findByRole("textbox", { name: /e-mail/i }),
    SELLER.email,
  );
  await user.type(screen.getByLabelText(/^senha/i), PASSWORD);
  await user.click(screen.getByRole("button", { name: "Entrar" }));
  return user;
}

describe("authenticator code after the password", () => {
  it("asks for the code after a correct password, without opening the portal", async () => {
    setupSignIn();
    const { router } = renderAppAt("/entrar");

    await passwordStep();

    const heading = await screen.findByRole("heading", {
      level: 2,
      name: "Digite o código",
    });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(
      screen.getByText(/digite os 6 dígitos de distrilux/i),
    ).toBeInTheDocument();
    const field = screen.getByRole("textbox", {
      name: /código de 6 dígitos/i,
    });
    expect(field).toHaveAttribute("inputmode", "numeric");
    expect(field).toHaveAttribute("autocomplete", "one-time-code");
    expect(router.state.location.pathname).toBe("/entrar");
    expect(screen.queryByRole("navigation", { name: "Menu principal" })).toBe(
      null,
    );
  });

  it("opens the role home with the correct code", async () => {
    const state = setupSignIn();
    const { router } = renderAppAt("/entrar");
    await passwordStep();

    await enterCode();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/clientes");
    expect(state.verifyBodies).toEqual([
      { challenge: SIGN_IN_CHALLENGE, code: TEST_CODE },
    ]);
  });

  it("shows the wrong-code alert, clears the field, and lets the user try again", async () => {
    setupSignIn();
    renderAppAt("/entrar");
    await passwordStep();

    await enterCode("000000");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      new RegExp(`^${INVALID_CODE_MESSAGE.replace(".", "\\.")}$`),
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Digite o código" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: /código de 6 dígitos/i }),
    ).toHaveValue("");

    await enterCode();
    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
  });

  it("returns to the password with the ended alert when the challenge is over", async () => {
    setupSignIn(() => challengeEndedProblem());
    renderAppAt("/entrar");
    await passwordStep();

    await enterCode();

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      CHALLENGE_ENDED_MESSAGE,
    );
  });

  it("returns to the password when the account changed between the steps", async () => {
    setupSignIn(() =>
      HttpResponse.json(
        {
          type: "https://distrilux.dev/problems/sign-in-wrong-step",
          title: "Conflict",
          status: 409,
          detail: "Cadastre o app autenticador antes de digitar o código.",
        },
        { status: 409 },
      ),
    );
    renderAppAt("/entrar");
    await passwordStep();

    await enterCode();

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível continuar. Entre com a senha de novo.",
    );
  });

  it("keeps the code step when the verification is unavailable", async () => {
    setupSignIn(() => HttpResponse.json({}, { status: 503 }));
    renderAppAt("/entrar");
    await passwordStep();

    await enterCode();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível verificar agora. Tente novamente.",
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Digite o código" }),
    ).toBeInTheDocument();
  });

  it.each(["12ab56", "12345"])(
    "refuses %s inline without a request",
    async (typed) => {
      const state = setupSignIn();
      renderAppAt("/entrar");
      await passwordStep();

      await enterCode(typed);

      const field = screen.getByRole("textbox", {
        name: /código de 6 dígitos/i,
      });
      expect(field).toHaveAccessibleDescription(
        "Digite os 6 números que aparecem no app.",
      );
      expect(state.verifyBodies).toEqual([]);
    },
  );

  it("signs in with a recovery code", async () => {
    const state = setupSignIn();
    const { router } = renderAppAt("/entrar");
    const user = await passwordStep();

    await user.click(
      await screen.findByRole("button", {
        name: "Usar um código de recuperação",
      }),
    );
    await user.type(
      screen.getByRole("textbox", { name: /código de recuperação/i }),
      RECOVERY_CODE,
    );
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/clientes");
    expect(state.verifyBodies).toEqual([
      { challenge: SIGN_IN_CHALLENGE, recoveryCode: RECOVERY_CODE },
    ]);
  });

  async function typeRecoveryCode(
    user: ReturnType<typeof userEvent.setup>,
    typed: string,
  ) {
    await user.click(
      await screen.findByRole("button", {
        name: "Usar um código de recuperação",
      }),
    );
    await user.type(
      screen.getByRole("textbox", { name: /código de recuperação/i }),
      typed,
    );
    await user.click(screen.getByRole("button", { name: "Confirmar" }));
  }

  it.each(["ABCDE-FGH2", "ABCDE-FGH01"])(
    "refuses the recovery code %s inline without a request",
    async (typed) => {
      const state = setupSignIn();
      renderAppAt("/entrar");
      const user = await passwordStep();

      await typeRecoveryCode(user, typed);

      expect(
        screen.getByRole("textbox", { name: /código de recuperação/i }),
      ).toHaveAccessibleDescription(
        "Digite o código como aparece na lista, por exemplo ABCDE-FGH23.",
      );
      expect(state.verifyBodies).toEqual([]);
    },
  );

  it("sends a recovery code typed in lowercase and with spaces as shown in the list", async () => {
    const state = setupSignIn();
    renderAppAt("/entrar");
    const user = await passwordStep();

    await typeRecoveryCode(user, "abcde fgh23");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(state.verifyBodies).toEqual([
      { challenge: SIGN_IN_CHALLENGE, recoveryCode: RECOVERY_CODE },
    ]);
  });

  it("goes back to an empty Entrar form and drops the challenge", async () => {
    const state = setupSignIn();
    renderAppAt("/entrar");
    const user = await passwordStep();

    await user.click(
      await screen.findByRole("button", {
        name: "Voltar para o e-mail e a senha",
      }),
    );

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /e-mail/i })).toHaveValue("");
    expect(screen.getByLabelText(/^senha/i)).toHaveValue("");
    expect(state.verifyBodies).toEqual([]);
  });

  it("stores nothing in web storage during the sign-in", async () => {
    setupSignIn();
    renderAppAt("/entrar");
    await passwordStep();
    await screen.findByRole("heading", { level: 2, name: "Digite o código" });

    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);

    await enterCode();
    await screen.findByRole("heading", { level: 1, name: "Clientes" });
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });
});
