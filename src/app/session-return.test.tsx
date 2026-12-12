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
import {
  API_BASE_URL,
  emptyCommercialPanelHandlers,
  emptyFinanceQueueHandler,
  FRESH_SYNC_STATUS,
  TEST_USERS,
} from "./testing/portal-fixtures";
import { customerListBody } from "./testing/customer-fixtures";
import {
  challengeBody,
  enterCode,
  invalidCodeProblem,
  TEST_CODE,
} from "./testing/two-factor-fixtures";

const PASSWORD = "DistriluxDev#2026";

const SELLER = TEST_USERS.VENDEDOR;
const MANAGER = TEST_USERS.GERENTE;

const UNAUTHORIZED = {
  status: 401,
  title: "Unauthorized",
  detail: "Sessão ausente ou inválida.",
  message: "Sessão ausente ou inválida.",
};

/**
 * A fake session: `expired` makes every portal request answer 401 while
 * `/me` still answers with the user, as when the session expires between
 * the screen loading and its next request.
 */
function setupSession({
  user = null,
  expired = false,
  loginMessage = "E-mail ou senha incorretos",
}: {
  user?: AuthenticatedUser | null;
  expired?: boolean;
  loginMessage?: string;
} = {}) {
  const state = {
    user,
    expired,
    pending: null as AuthenticatedUser | null,
  };

  server.use(
    // A manager lands on the Painel do comercial (S3-05).
    ...emptyCommercialPanelHandlers(),
    emptyFinanceQueueHandler(),
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      state.user
        ? HttpResponse.json({ user: state.user })
        : HttpResponse.json(UNAUTHORIZED, { status: 401 }),
    ),
    http.post(`${API_BASE_URL}/api/v1/auth/login`, async ({ request }) => {
      const body = (await request.json()) as {
        email?: string;
        password?: string;
      };
      const matched = [SELLER, MANAGER].find(
        (candidate) =>
          candidate.email === body.email?.trim().toLowerCase() &&
          body.password === PASSWORD,
      );
      if (!matched) {
        return HttpResponse.json(
          {
            status: 401,
            title: "Unauthorized",
            detail: loginMessage,
            message: loginMessage,
          },
          { status: 401 },
        );
      }
      // A correct password answers the challenge; the code opens the session.
      state.pending = matched;
      return HttpResponse.json(challengeBody());
    }),
    http.post(`${API_BASE_URL}/api/v1/auth/2fa/verify`, async ({ request }) => {
      const body = (await request.json()) as { code?: string };
      if (!state.pending || body.code !== TEST_CODE) {
        return invalidCodeProblem();
      }
      state.user = state.pending;
      state.pending = null;
      state.expired = false;
      return HttpResponse.json({ user: state.user });
    }),
    http.post(`${API_BASE_URL}/api/v1/auth/logout`, () => {
      state.user = null;
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      state.expired
        ? HttpResponse.json(UNAUTHORIZED, { status: 401 })
        : HttpResponse.json(FRESH_SYNC_STATUS),
    ),
    http.get(`${API_BASE_URL}/api/v1/customers`, () =>
      state.expired
        ? HttpResponse.json(UNAUTHORIZED, { status: 401 })
        : HttpResponse.json(customerListBody({ customers: [] })),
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

  return { router, queryClient };
}

async function signIn(email: string, password = PASSWORD) {
  const user = userEvent.setup();
  await user.type(
    await screen.findByRole("textbox", { name: /e-mail/i }),
    email,
  );
  await user.type(screen.getByLabelText(/^senha/i), password);
  await user.click(screen.getByRole("button", { name: "Entrar" }));
  if (password === PASSWORD) await enterCode();
}

function location(router: ReturnType<typeof renderAppAt>["router"]) {
  return `${router.state.location.pathname}${router.state.location.search}`;
}

describe("sign-in error", () => {
  it("always shows the fixed message, whatever text the server sends", async () => {
    setupSession({ loginMessage: "Invalid credentials" });
    const { router } = renderAppAt("/entrar");

    await signIn(SELLER.email, "SenhaIncorreta");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/^E-mail ou senha incorretos\.$/);
    expect(alert).not.toHaveTextContent("Invalid credentials");
    expect(router.state.location.pathname).toBe("/entrar");
  });
});

describe("return to the requested screen", () => {
  it("keeps the requested screen when a signed-out visitor opens it, and opens it after sign-in", async () => {
    setupSession();
    const { router } = renderAppAt("/pedidos");

    await screen.findByRole("heading", { level: 2, name: "Entrar" });
    expect(location(router)).toBe("/entrar?voltar=%2Fpedidos");

    await signIn(SELLER.email);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
    expect(location(router)).toBe("/pedidos");
    // The session lives only in the HTTP-only cookie (ADR-0001).
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });

  it("lands on the role home when the requested screen belongs to another role", async () => {
    setupSession();
    const { router } = renderAppAt("/entrar?voltar=%2Fusuarios");

    await signIn(SELLER.email);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(location(router)).toBe("/clientes");
    expect(
      screen.queryByText("Você não tem acesso a esta página"),
    ).not.toBeInTheDocument();
  });

  it.each(["https://example.com", "//example.com", "/rota-inexistente"])(
    "ignores %s and lands on the role home",
    async (address) => {
      setupSession();
      const { router } = renderAppAt(
        `/entrar?voltar=${encodeURIComponent(address)}`,
      );

      await signIn(SELLER.email);

      expect(
        await screen.findByRole("heading", { level: 1, name: "Clientes" }),
      ).toBeInTheDocument();
      expect(location(router)).toBe("/clientes");
    },
  );

  it("opens the requested screen for a user who is already signed in", async () => {
    setupSession({ user: MANAGER });
    const { router } = renderAppAt("/entrar?voltar=%2Fcontratos");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Contratos e avisos",
      }),
    ).toBeInTheDocument();
    expect(location(router)).toBe("/contratos");
  });
});

describe("expired session", () => {
  it("goes to sign-in keeping the screen when a request is rejected, and returns to it", async () => {
    setupSession({ user: SELLER, expired: true });
    const { router } = renderAppAt("/pedidos");

    await screen.findByRole("heading", { level: 2, name: "Entrar" });
    expect(location(router)).toBe("/entrar?voltar=%2Fpedidos");

    await signIn(SELLER.email);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
    expect(location(router)).toBe("/pedidos");
  });

  it("goes to sign-in keeping the screen when the portal is reopened after the expiry", async () => {
    setupSession({ user: null });
    const { router } = renderAppAt("/pedidos?status=Rascunho");

    await screen.findByRole("heading", { level: 2, name: "Entrar" });
    expect(location(router)).toBe(
      "/entrar?voltar=%2Fpedidos%3Fstatus%3DRascunho",
    );
  });
});

describe("Sair", () => {
  it("does not remember the screen, so the next sign-in lands on the role home", async () => {
    setupSession({ user: SELLER });
    const user = userEvent.setup();
    const { router } = renderAppAt("/pedidos");

    await screen.findByRole("heading", { level: 1, name: "Meus pedidos" });
    await user.click(screen.getByRole("button", { name: "Sair" }));

    await screen.findByRole("heading", { level: 2, name: "Entrar" });
    await waitFor(() => {
      expect(location(router)).toBe("/entrar");
    });

    await signIn(SELLER.email);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(location(router)).toBe("/clientes");
  });
});

describe("data of the previous user", () => {
  // Stands for any screen data, such as a seller's portfolio (RN-08).
  const SCREEN_DATA_KEY = ["portal-data", "carteira"] as const;

  it("is forgotten on Sair", async () => {
    setupSession({ user: SELLER });
    const user = userEvent.setup();
    const { queryClient } = renderAppAt("/pedidos");
    await screen.findByRole("heading", { level: 1, name: "Meus pedidos" });
    queryClient.setQueryData(SCREEN_DATA_KEY, ["C0003"]);

    await user.click(screen.getByRole("button", { name: "Sair" }));

    await screen.findByRole("heading", { level: 2, name: "Entrar" });
    expect(queryClient.getQueryData(SCREEN_DATA_KEY)).toBeUndefined();
  });

  it("is forgotten when the session expires", async () => {
    const session = setupSession({ user: SELLER });
    const { queryClient } = renderAppAt("/pedidos");
    await screen.findByRole("heading", { level: 1, name: "Meus pedidos" });
    queryClient.setQueryData(SCREEN_DATA_KEY, ["C0003"]);

    session.expired = true;
    await queryClient.refetchQueries({ queryKey: ["erp-sync", "status"] });

    await screen.findByRole("heading", { level: 2, name: "Entrar" });
    expect(queryClient.getQueryData(SCREEN_DATA_KEY)).toBeUndefined();
  });

  it("is forgotten when someone signs in", async () => {
    setupSession();
    const { queryClient } = renderAppAt("/entrar");
    await screen.findByRole("heading", { level: 2, name: "Entrar" });
    queryClient.setQueryData(SCREEN_DATA_KEY, ["C0003"]);

    await signIn(MANAGER.email);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Painel do comercial",
      }),
    ).toBeInTheDocument();
    expect(queryClient.getQueryData(SCREEN_DATA_KEY)).toBeUndefined();
  });
});
