import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { createPortalApiClient } from "./api-client";
import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";
import {
  API_BASE_URL,
  FRESH_SYNC_STATUS,
  TEST_USERS,
} from "./testing/portal-fixtures";
import {
  CHALLENGE_ENDED_MESSAGE,
  challengeBody,
  challengeEndedProblem,
  INVALID_CODE_MESSAGE,
  invalidCodeProblem,
  SIGN_IN_CHALLENGE,
  TEST_CODE,
} from "./testing/two-factor-fixtures";

const PASSWORD = "DistriluxDev#2026";
const ADMIN = TEST_USERS.ADMINISTRADOR;
const SECRET = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
const OTPAUTH = `otpauth://totp/DistriLux:${encodeURIComponent(ADMIN.email)}?secret=${SECRET}&issuer=DistriLux`;
const RECOVERY_CODES = [
  "AB2CD-EF3GH",
  "IJ4KL-MN5OP",
  "QR6ST-UV7WX",
  "YZ2AB-CD3EF",
  "GH4IJ-KL5MN",
  "OP6QR-ST7UV",
  "WX2YZ-AB3CD",
  "EF4GH-IJ5KL",
  "MN6OP-QR7ST",
  "UV2WX-YZ3AB",
];

const UNAUTHORIZED = {
  status: 401,
  title: "Unauthorized",
  detail: "Sessão ausente ou inválida.",
  message: "Sessão ausente ou inválida.",
};

type Overrides = {
  setup?: () => Response | undefined;
  confirm?: () => Response | undefined;
};

/** A fake API where Lucas's password answers an `enroll` challenge. */
function setupEnrollment(overrides: Overrides = {}) {
  const state = {
    user: null as AuthenticatedUser | null,
    setupCalls: 0,
    confirmBodies: [] as unknown[],
  };

  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      state.user
        ? HttpResponse.json({ user: state.user })
        : HttpResponse.json(UNAUTHORIZED, { status: 401 }),
    ),
    http.post(`${API_BASE_URL}/api/v1/auth/login`, () =>
      HttpResponse.json(challengeBody("enroll")),
    ),
    http.post(`${API_BASE_URL}/api/v1/auth/2fa/setup`, () => {
      state.setupCalls += 1;
      return (
        overrides.setup?.() ??
        HttpResponse.json({ otpauthUri: OTPAUTH, secret: SECRET })
      );
    }),
    http.post(
      `${API_BASE_URL}/api/v1/auth/2fa/confirm`,
      async ({ request }) => {
        const body = (await request.json()) as { code?: string };
        state.confirmBodies.push(body);
        const override = overrides.confirm?.();
        if (override) return override;
        if (body.code !== TEST_CODE) return invalidCodeProblem();
        state.user = ADMIN;
        return HttpResponse.json({
          user: ADMIN,
          recoveryCodes: RECOVERY_CODES,
        });
      },
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json(FRESH_SYNC_STATUS),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
      HttpResponse.json({ runs: [] }),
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
    ADMIN.email,
  );
  await user.type(screen.getByLabelText(/^senha/i), PASSWORD);
  await user.click(screen.getByRole("button", { name: "Entrar" }));
  return user;
}

async function confirmCode(
  user: ReturnType<typeof userEvent.setup>,
  code = TEST_CODE,
) {
  await user.type(
    await screen.findByRole("textbox", { name: /código de 6 dígitos/i }),
    code,
  );
  await user.click(screen.getByRole("button", { name: "Ativar e entrar" }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("authenticator enrollment on the first access", () => {
  it("shows the steps, the QR code, and the key grouped for typing", async () => {
    setupEnrollment();
    const { router } = renderAppAt("/entrar");

    await passwordStep();

    const heading = await screen.findByRole("heading", {
      level: 2,
      name: "Cadastre o app autenticador",
    });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByText(/google authenticator/i)).toBeInTheDocument();
    expect(screen.getByText(/microsoft authenticator/i)).toBeInTheDocument();
    expect(
      await screen.findByRole("img", {
        name: "QR code para cadastrar o DistriLux no app autenticador",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP"),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/entrar");
  });

  it("confirms with the code and shows the 10 recovery codes", async () => {
    const state = setupEnrollment();
    renderAppAt("/entrar");
    const user = await passwordStep();

    await confirmCode(user);

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Guarde seus códigos de recuperação",
      }),
    ).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Códigos de recuperação" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(RECOVERY_CODES);
    expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled();
    expect(state.confirmBodies).toEqual([
      { challenge: SIGN_IN_CHALLENGE, code: TEST_CODE },
    ]);
  });

  it("keeps the QR code and the key after a wrong code", async () => {
    setupEnrollment();
    renderAppAt("/entrar");
    const user = await passwordStep();

    await confirmCode(user, "000000");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      INVALID_CODE_MESSAGE,
    );
    expect(
      screen.getByRole("img", {
        name: "QR code para cadastrar o DistriLux no app autenticador",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP"),
    ).toBeInTheDocument();
  });

  it("refuses letters or fewer than 6 digits inline without a request", async () => {
    const state = setupEnrollment();
    renderAppAt("/entrar");
    const user = await passwordStep();

    await confirmCode(user, "12a4");

    expect(
      screen.getByRole("textbox", { name: /código de 6 dígitos/i }),
    ).toHaveAccessibleDescription("Digite os 6 números que aparecem no app.");
    expect(state.confirmBodies).toEqual([]);
  });

  it("returns to the password when the challenge ended", async () => {
    setupEnrollment({ confirm: () => challengeEndedProblem() });
    renderAppAt("/entrar");
    const user = await passwordStep();

    await confirmCode(user);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      CHALLENGE_ENDED_MESSAGE,
    );
  });

  it("does not show an incomplete list of recovery codes", async () => {
    setupEnrollment({
      confirm: () =>
        HttpResponse.json({
          user: ADMIN,
          recoveryCodes: RECOVERY_CODES.slice(0, 9),
        }),
    });
    renderAppAt("/entrar");
    const user = await passwordStep();

    await confirmCode(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível verificar agora. Tente novamente.",
    );
    expect(
      screen.queryByRole("heading", {
        name: "Guarde seus códigos de recuperação",
      }),
    ).toBe(null);
  });

  it("goes back to an empty Entrar form from the enrollment", async () => {
    setupEnrollment();
    renderAppAt("/entrar");
    const user = await passwordStep();
    await screen.findByRole("img", { name: /qr code/i });

    await user.click(
      screen.getByRole("button", { name: "Voltar para o e-mail e a senha" }),
    );

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /e-mail/i })).toHaveValue("");
    expect(screen.queryByRole("alert")).toBe(null);
  });

  it("only offers going back when the challenge ended before the key", async () => {
    const state = setupEnrollment({ setup: () => challengeEndedProblem() });
    renderAppAt("/entrar");
    const user = await passwordStep();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      CHALLENGE_ENDED_MESSAGE,
    );
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).toBe(null);

    await user.click(
      screen.getByRole("button", { name: "Voltar para o e-mail e a senha" }),
    );

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(state.setupCalls).toBe(1);
  });

  it("offers to try again when the key could not be prepared", async () => {
    let failing = true;
    const state = setupEnrollment({
      setup: () =>
        failing ? HttpResponse.json({}, { status: 500 }) : undefined,
    });
    renderAppAt("/entrar");
    const user = await passwordStep();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível preparar o cadastro. Tente novamente.",
    );
    expect(screen.queryByRole("img", { name: /qr code/i })).toBe(null);

    failing = false;
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByRole("img", {
        name: "QR code para cadastrar o DistriLux no app autenticador",
      }),
    ).toBeInTheDocument();
    expect(state.setupCalls).toBe(2);
  });
});

describe("recovery codes shown once", () => {
  async function reachRecoveryCodes(initialPath = "/entrar") {
    setupEnrollment();
    const rendered = renderAppAt(initialPath);
    const user = await passwordStep();
    await confirmCode(user);
    await screen.findByRole("heading", {
      level: 2,
      name: "Guarde seus códigos de recuperação",
    });
    return { ...rendered, user };
  }

  it("copies the codes, one per line", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { user } = await reachRecoveryCodes();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    await user.click(screen.getByRole("button", { name: "Copiar códigos" }));

    expect(writeText).toHaveBeenCalledWith(RECOVERY_CODES.join("\n"));
    expect(await screen.findByText("Códigos copiados.")).toBeInTheDocument();
  });

  it("says when the codes could not be copied, keeping them on the screen", async () => {
    const { user } = await reachRecoveryCodes();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new Error("denied")) },
      configurable: true,
    });

    await user.click(screen.getByRole("button", { name: "Copiar códigos" }));

    expect(
      await screen.findByText(
        "Não foi possível copiar. Selecione os códigos e copie.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(RECOVERY_CODES[0])).toBeInTheDocument();
  });

  it("opens the role home only after the codes were kept, and forgets them", async () => {
    const { router, user } = await reachRecoveryCodes();

    await user.click(
      screen.getByRole("checkbox", {
        name: "Guardei os códigos em um lugar seguro",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Continuar" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Usuários" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/usuarios");
    expect(screen.queryByText(RECOVERY_CODES[0])).toBe(null);
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });

  it("opens the requested screen after the enrollment", async () => {
    const { router, user } = await reachRecoveryCodes("/entrar?voltar=%2Fsync");

    await user.click(
      screen.getByRole("checkbox", {
        name: "Guardei os códigos em um lugar seguro",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Continuar" }));

    await waitFor(() => expect(router.state.location.pathname).toBe("/sync"));
  });
});
