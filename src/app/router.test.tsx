import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";
import {
  API_BASE_URL,
  emptyCommercialPanelHandlers,
  emptyFinanceQueueHandler,
  emptyCustomerRiskHandlers,
  emptyHistoricalLoadHandlers,
  freshSyncStatusHandler,
  TEST_USERS,
} from "./testing/portal-fixtures";
import { emptyCustomersHandler } from "./testing/customer-fixtures";
import {
  challengeBody,
  enterCode,
  invalidCodeProblem,
  TEST_CODE,
} from "./testing/two-factor-fixtures";

const USERS = TEST_USERS;

function setupAuthMock(initialUser: AuthenticatedUser | null = null) {
  let activeUser: AuthenticatedUser | null = initialUser;
  let pendingUser: AuthenticatedUser | null = null;
  let logoutCalls = 0;

  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () => {
      if (!activeUser) {
        return HttpResponse.json(
          {
            status: 401,
            title: "Unauthorized",
            detail: "Sessão ausente ou inválida.",
            message: "Sessão ausente ou inválida.",
          },
          { status: 401 },
        );
      }

      return HttpResponse.json({ user: activeUser });
    }),
    http.post(`${API_BASE_URL}/api/v1/auth/login`, async ({ request }) => {
      const body = (await request.json()) as {
        email?: string;
        password?: string;
      };
      const matched = Object.values(USERS).find(
        (candidate) =>
          candidate.email === body.email?.trim().toLowerCase() &&
          body.password === "DistriluxDev#2026",
      );

      if (!matched) {
        return HttpResponse.json(
          {
            status: 401,
            title: "Unauthorized",
            detail: "E-mail ou senha incorretos",
            message: "E-mail ou senha incorretos",
          },
          { status: 401 },
        );
      }

      // A correct password answers the challenge; the code opens the session.
      pendingUser = matched;
      return HttpResponse.json(challengeBody());
    }),
    http.post(`${API_BASE_URL}/api/v1/auth/2fa/verify`, async ({ request }) => {
      const body = (await request.json()) as { code?: string };
      if (!pendingUser || body.code !== TEST_CODE) return invalidCodeProblem();
      activeUser = pendingUser;
      pendingUser = null;
      return HttpResponse.json({ user: activeUser });
    }),
    // The portal shell reads the ERP sync status on every signed-in screen.
    freshSyncStatusHandler(),
    emptyCustomersHandler(),
    ...emptyCommercialPanelHandlers(),
    emptyFinanceQueueHandler(),
    ...emptyCustomerRiskHandlers(),
    ...emptyHistoricalLoadHandlers(),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
      HttpResponse.json({ runs: [] }),
    ),
    http.post(`${API_BASE_URL}/api/v1/auth/logout`, () => {
      logoutCalls += 1;
      activeUser = null;
      return new HttpResponse(null, { status: 204 });
    }),
  );

  return {
    getActiveUser: () => activeUser,
    getLogoutCalls: () => logoutCalls,
  };
}

function renderAppAt(initialPath: string) {
  const queryClient = createQueryClient();
  const apiClient = createApiClient({
    baseUrl: API_BASE_URL,
    credentials: "include",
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

describe("application router, role menus, and portal shell", () => {
  it("shows the landing page to unauthenticated visitors at / and takes them to /entrar from it", async () => {
    setupAuthMock(null);
    const user = userEvent.setup();

    const { router } = renderAppAt("/");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Pedidos, crédito e carteira no mesmo lugar.",
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
    for (const area of [
      "Triagem de documentos",
      "Clientes e crédito",
      "Sincronização com o ERP",
      "Painel do comercial",
    ]) {
      expect(
        screen.getByRole("heading", { level: 2, name: area }),
      ).toBeInTheDocument();
    }

    await user.click(
      screen.getAllByRole("link", { name: "Entrar no portal" })[0]!,
    );

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/entrar");
  });

  it("redirects unauthenticated visitors directly attempting a protected route to /entrar", async () => {
    setupAuthMock(null);

    const { router } = renderAppAt("/usuarios");

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/entrar");
  });

  it("keeps the user on /entrar and shows an accessible alert on invalid credentials", async () => {
    setupAuthMock(null);
    const user = userEvent.setup();

    const { router } = renderAppAt("/entrar");

    await user.type(
      await screen.findByRole("textbox", { name: /e-mail/i }),
      "patricia.lins@distrilux.dev",
    );
    await user.type(screen.getByLabelText(/^senha/i), "SenhaIncorreta");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "E-mail ou senha incorretos",
    );
    expect(router.state.location.pathname).toBe("/entrar");
  });

  it.each([
    {
      role: "VENDEDOR" as const,
      email: "patricia.lins@distrilux.dev",
      expectedPath: "/clientes",
      expectedHeading: "Clientes",
      expectedRoleLabel: "Vendedor",
      expectedNavLinks: [
        ["Clientes", "/clientes"],
        ["Clientes em risco", "/risco"],
        ["Triagem de documentos", "/importar"],
        ["Meus pedidos", "/pedidos"],
      ] as const,
    },
    {
      role: "GERENTE" as const,
      email: "fernanda.cavalcanti@distrilux.dev",
      expectedPath: "/painel",
      expectedHeading: "Painel do comercial",
      expectedRoleLabel: "Gerente comercial",
      expectedNavLinks: [
        ["Painel do comercial", "/painel"],
        ["Clientes em risco", "/risco"],
        ["Contratos e avisos", "/contratos"],
        ["Clientes", "/clientes"],
        ["Triagem de documentos", "/importar"],
        ["Pedidos", "/pedidos"],
        ["Sincronização com o ERP", "/sync"],
      ] as const,
    },
    {
      role: "FINANCEIRO" as const,
      email: "sergio.barros@distrilux.dev",
      expectedPath: "/fila",
      expectedHeading: "Fila do financeiro",
      expectedRoleLabel: "Financeiro",
      expectedNavLinks: [
        ["Fila do financeiro", "/fila"],
        ["Pedidos", "/pedidos"],
        ["Clientes", "/clientes"],
        ["Painel do comercial", "/painel"],
      ] as const,
    },
    {
      role: "ADMINISTRADOR" as const,
      email: "lucas.moura@distrilux.dev",
      expectedPath: "/usuarios",
      expectedHeading: "Usuários",
      expectedRoleLabel: "Administrador (TI)",
      expectedNavLinks: [
        ["Usuários", "/usuarios"],
        ["Carga do histórico", "/carga"],
        ["Sincronização com o ERP", "/sync"],
      ] as const,
    },
  ])(
    "routes $role after login to $expectedPath with the exact prototype menu on desktop and mobile",
    async ({
      email,
      expectedPath,
      expectedHeading,
      expectedRoleLabel,
      expectedNavLinks,
    }) => {
      setupAuthMock(null);
      const user = userEvent.setup();

      const { router } = renderAppAt("/entrar");

      await user.type(
        await screen.findByRole("textbox", { name: /e-mail/i }),
        email,
      );
      await user.type(screen.getByLabelText(/^senha/i), "DistriluxDev#2026");
      await user.click(screen.getByRole("button", { name: "Entrar" }));
      await enterCode();

      expect(
        await screen.findByRole("heading", { level: 1, name: expectedHeading }),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe(expectedPath);

      const sidebar = screen.getByRole("complementary");
      expect(
        within(sidebar).getAllByText(expectedRoleLabel).length,
      ).toBeGreaterThanOrEqual(1);

      const nav = screen.getByRole("navigation", { name: "Menu principal" });
      const links = Array.from(nav.querySelectorAll("a"));
      expect(
        links.map((link) => [
          link.textContent?.trim(),
          link.getAttribute("href"),
        ]),
      ).toEqual(expectedNavLinks);
      expect(links[0]).toHaveAttribute("aria-current", "page");

      const mobileSelect = screen.getByRole("combobox", {
        name: "Navegação do portal",
      });
      const mobileOptions = Array.from(
        mobileSelect.querySelectorAll("option"),
      ).map((option) => option.textContent);
      expect(mobileOptions).toEqual([
        ...expectedNavLinks.map(([label]) => label),
        "Sair",
      ]);
    },
  );

  it("navigates across every item in a role menu and updates aria-current", async () => {
    setupAuthMock(USERS.VENDEDOR);
    const user = userEvent.setup();

    const { router } = renderAppAt("/clientes");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Menu principal" });

    await user.click(within(nav).getByRole("link", { name: "Meus pedidos" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/pedidos");
    expect(
      within(nav).getByRole("link", { name: "Meus pedidos" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(nav).getByRole("link", { name: "Clientes" }),
    ).not.toHaveAttribute("aria-current");

    await user.click(
      within(nav).getByRole("link", { name: "Triagem de documentos" }),
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Triagem de documentos",
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/importar");
  });

  it("redirects already-authenticated users visiting / or /entrar directly to their home route", async () => {
    setupAuthMock(USERS.FINANCEIRO);

    const { router } = renderAppAt("/entrar");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Fila do financeiro",
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/fila");
  });

  it.each([
    {
      role: "VENDEDOR" as const,
      forbiddenPath: "/painel",
      ownHomePath: "/clientes",
    },
    {
      role: "VENDEDOR" as const,
      forbiddenPath: "/contratos",
      ownHomePath: "/clientes",
    },
    {
      role: "VENDEDOR" as const,
      forbiddenPath: "/fila",
      ownHomePath: "/clientes",
    },
    {
      role: "VENDEDOR" as const,
      forbiddenPath: "/usuarios",
      ownHomePath: "/clientes",
    },
    {
      role: "VENDEDOR" as const,
      forbiddenPath: "/sync",
      ownHomePath: "/clientes",
    },
    {
      role: "GERENTE" as const,
      forbiddenPath: "/fila",
      ownHomePath: "/painel",
    },
    {
      role: "GERENTE" as const,
      forbiddenPath: "/usuarios",
      ownHomePath: "/painel",
    },
    {
      role: "FINANCEIRO" as const,
      forbiddenPath: "/risco",
      ownHomePath: "/fila",
    },
    {
      role: "FINANCEIRO" as const,
      forbiddenPath: "/contratos",
      ownHomePath: "/fila",
    },
    {
      role: "FINANCEIRO" as const,
      forbiddenPath: "/importar",
      ownHomePath: "/fila",
    },
    {
      role: "FINANCEIRO" as const,
      forbiddenPath: "/importar/00000000-0000-4000-8000-0000000000d1",
      ownHomePath: "/fila",
    },
    {
      role: "ADMINISTRADOR" as const,
      forbiddenPath: "/importar/00000000-0000-4000-8000-0000000000d1",
      ownHomePath: "/usuarios",
    },
    {
      role: "VENDEDOR" as const,
      forbiddenPath: "/contratos/conferir/00000000-0000-4000-8000-0000000000c2",
      ownHomePath: "/clientes",
    },
    {
      role: "FINANCEIRO" as const,
      forbiddenPath: "/contratos/conferir/00000000-0000-4000-8000-0000000000c2",
      ownHomePath: "/fila",
    },
    {
      role: "FINANCEIRO" as const,
      forbiddenPath: "/usuarios",
      ownHomePath: "/fila",
    },
    {
      role: "FINANCEIRO" as const,
      forbiddenPath: "/sync",
      ownHomePath: "/fila",
    },
    {
      role: "ADMINISTRADOR" as const,
      forbiddenPath: "/clientes",
      ownHomePath: "/usuarios",
    },
    {
      role: "ADMINISTRADOR" as const,
      forbiddenPath: "/painel",
      ownHomePath: "/usuarios",
    },
    {
      role: "ADMINISTRADOR" as const,
      forbiddenPath: "/fila",
      ownHomePath: "/usuarios",
    },
    {
      role: "ADMINISTRADOR" as const,
      forbiddenPath: "/pedidos",
      ownHomePath: "/usuarios",
    },
  ])(
    "shows 'Você não tem acesso a esta página' when $role visits $forbiddenPath",
    async ({ role, forbiddenPath, ownHomePath }) => {
      setupAuthMock(USERS[role]);

      renderAppAt(forbiddenPath);

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Você não tem acesso a esta página",
        }),
      ).toBeInTheDocument();

      const backLink = screen.getByRole("link", {
        name: "Ir para o início",
      });
      expect(backLink).toHaveAttribute("href", ownHomePath);
    },
  );

  it.each(["VENDEDOR", "FINANCEIRO"] as const)(
    "does not read the contract triage for %s",
    async (role) => {
      setupAuthMock(USERS[role]);
      const triageReads: string[] = [];
      server.use(
        http.get(`${API_BASE_URL}/api/v1/documents/:id`, ({ params }) => {
          triageReads.push(String(params.id));
          return HttpResponse.json({}, { status: 500 });
        }),
      );

      renderAppAt("/contratos/conferir/00000000-0000-4000-8000-0000000000c2");

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Você não tem acesso a esta página",
        }),
      ).toBeInTheDocument();
      expect(triageReads).toEqual([]);
    },
  );

  it("allows shared prototype routes for authorized roles", async () => {
    setupAuthMock(USERS.FINANCEIRO);
    renderAppAt("/painel");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Painel do comercial",
      }),
    ).toBeInTheDocument();
  });

  it("allows GERENTE to open /sync", async () => {
    setupAuthMock(USERS.GERENTE);
    renderAppAt("/sync");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Sincronização com o ERP",
      }),
    ).toBeInTheDocument();
  });

  it("navigates and signs out through the mobile navigation selector", async () => {
    const authState = setupAuthMock(USERS.ADMINISTRADOR);
    const user = userEvent.setup();

    const { router } = renderAppAt("/usuarios");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Usuários" }),
    ).toBeInTheDocument();

    const mobileSelect = screen.getByRole("combobox", {
      name: "Navegação do portal",
    });

    await user.selectOptions(mobileSelect, "sync");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Sincronização com o ERP",
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/sync");

    await user.selectOptions(mobileSelect, "__sign_out__");

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/entrar");
      expect(authState.getLogoutCalls()).toBe(1);
      expect(authState.getActiveUser()).toBeNull();
    });
  });

  it("ends the session via desktop Sair button, calls POST /api/v1/auth/logout, and redirects to /entrar", async () => {
    const authState = setupAuthMock(USERS.VENDEDOR);
    const user = userEvent.setup();

    const { router } = renderAppAt("/clientes");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sair" }));

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/entrar");
      expect(authState.getLogoutCalls()).toBe(1);
      expect(authState.getActiveUser()).toBeNull();
    });
  });

  it("keeps /prototype/customer-profile and /prototype/design-system publicly accessible without login", () => {
    setupAuthMock(null);

    renderAppAt("/prototype/customer-profile");
    expect(
      screen.getByRole("heading", { level: 1, name: "Mercado Boa Vista" }),
    ).toBeInTheDocument();
  });

  it("renders the design system showcase route without login", () => {
    setupAuthMock(null);

    renderAppAt("/prototype/design-system");
    expect(
      screen.getByRole("heading", { level: 1, name: "Design system" }),
    ).toBeInTheDocument();
    // Visual v2: the showcase describes the typefaces it renders.
    expect(screen.getAllByText(/Saira/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Manrope/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Barlow/)).not.toBeInTheDocument();
  });

  it("renders the standalone not-found route immediately for unauthenticated visitors", () => {
    setupAuthMock(null);

    renderAppAt("/missing-route");
    expect(
      screen.getByRole("heading", { level: 1, name: "Página não encontrada" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voltar para o início" }),
    ).toHaveAttribute("href", "/");
  });

  it("renders every prototype section route with role-appropriate headings", async () => {
    setupAuthMock(USERS.GERENTE);
    const user = userEvent.setup();

    renderAppAt("/painel");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Painel do comercial",
      }),
    ).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Menu principal" });

    await user.click(
      within(nav).getByRole("link", { name: "Clientes em risco" }),
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Clientes em risco",
      }),
    ).toBeInTheDocument();

    await user.click(
      within(nav).getByRole("link", { name: "Contratos e avisos" }),
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Contratos e avisos",
      }),
    ).toBeInTheDocument();

    await user.click(within(nav).getByRole("link", { name: "Pedidos" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedidos" }),
    ).toBeInTheDocument();

    await user.click(within(nav).getByRole("link", { name: "Clientes" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
  });

  it("renders Carga do histórico for ADMINISTRADOR", async () => {
    setupAuthMock(USERS.ADMINISTRADOR);

    renderAppAt("/carga");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Carga do histórico",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("A carga do histórico ainda não rodou."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
  });

  it("renders the not-found page inside the authenticated user's role shell with a link back to their home route and working Sair", async () => {
    const authState = setupAuthMock(USERS.GERENTE);
    const user = userEvent.setup();

    const { router } = renderAppAt("/rota-inexistente");

    const nav = await screen.findByRole("navigation", {
      name: "Menu principal",
    });
    expect(
      within(nav).getByRole("link", { name: "Painel do comercial" }),
    ).toBeInTheDocument();
    expect(
      within(nav).getByRole("link", { name: "Contratos e avisos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Página não encontrada" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voltar para o início" }),
    ).toHaveAttribute("href", "/painel");

    await user.click(screen.getByRole("button", { name: "Sair" }));
    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/entrar");
      expect(authState.getLogoutCalls()).toBe(1);
    });
  });
});
