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

const API_BASE_URL = "http://localhost:3001";

const USERS: Record<AuthenticatedUser["papel"], AuthenticatedUser> = {
  VENDEDOR: {
    id: "00000000-0000-4000-8000-000000000010",
    nome: "Patrícia Lins",
    email: "patricia.lins@distrilux.dev",
    papel: "VENDEDOR",
    vendedorErp: "Patrícia Lins",
  },
  GERENTE: {
    id: "00000000-0000-4000-8000-000000000020",
    nome: "Fernanda Cavalcanti",
    email: "fernanda.cavalcanti@distrilux.dev",
    papel: "GERENTE",
    vendedorErp: null,
  },
  FINANCEIRO: {
    id: "00000000-0000-4000-8000-000000000021",
    nome: "Sérgio Barros",
    email: "sergio.barros@distrilux.dev",
    papel: "FINANCEIRO",
    vendedorErp: null,
  },
  ADMINISTRADOR: {
    id: "00000000-0000-4000-8000-000000000030",
    nome: "Lucas Moura",
    email: "lucas.moura@distrilux.dev",
    papel: "ADMINISTRADOR",
    vendedorErp: null,
  },
};

function setupAuthMock(initialUser: AuthenticatedUser | null = null) {
  let activeUser: AuthenticatedUser | null = initialUser;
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

      activeUser = matched;
      return HttpResponse.json({ user: matched });
    }),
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

describe("application router and role-based access control", () => {
  it("redirects unauthenticated visitors from / and protected routes to /entrar", async () => {
    setupAuthMock(null);

    const { router } = renderAppAt("/");

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/entrar");
  });

  it("redirects unauthenticated visitors directly attempting a protected route to /entrar", async () => {
    setupAuthMock(null);

    const { router } = renderAppAt("/admin");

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
      expectedNavLinks: ["Clientes"],
    },
    {
      role: "GERENTE" as const,
      email: "fernanda.cavalcanti@distrilux.dev",
      expectedPath: "/painel",
      expectedHeading: "Painel gerencial",
      expectedRoleLabel: "Gerente comercial",
      expectedNavLinks: ["Painel", "Clientes"],
    },
    {
      role: "FINANCEIRO" as const,
      email: "sergio.barros@distrilux.dev",
      expectedPath: "/financeiro",
      expectedHeading: "Financeiro",
      expectedRoleLabel: "Financeiro",
      expectedNavLinks: ["Financeiro"],
    },
    {
      role: "ADMINISTRADOR" as const,
      email: "lucas.moura@distrilux.dev",
      expectedPath: "/admin",
      expectedHeading: "Administração",
      expectedRoleLabel: "Administrador",
      expectedNavLinks: ["Administração", "Painel", "Clientes", "Financeiro"],
    },
  ])(
    "routes $role after login to $expectedPath with role-filtered navigation",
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

      expect(
        await screen.findByRole("heading", { level: 1, name: expectedHeading }),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe(expectedPath);

      const sidebar = screen.getByRole("complementary");
      expect(
        within(sidebar).getAllByText(expectedRoleLabel).length,
      ).toBeGreaterThanOrEqual(1);

      const nav = screen.getByRole("navigation", { name: "Menu principal" });
      for (const linkLabel of expectedNavLinks) {
        expect(
          within(nav).getByRole("link", { name: linkLabel }),
        ).toBeInTheDocument();
      }
      expect(nav.querySelectorAll("a")).toHaveLength(expectedNavLinks.length);
    },
  );

  it("redirects already-authenticated users visiting / or /entrar directly to their home route", async () => {
    setupAuthMock(USERS.FINANCEIRO);

    const { router } = renderAppAt("/entrar");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Financeiro" }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/financeiro");
  });

  it.each([
    {
      role: "VENDEDOR" as const,
      forbiddenPath: "/painel",
      ownHomePath: "/clientes",
    },
    {
      role: "VENDEDOR" as const,
      forbiddenPath: "/financeiro",
      ownHomePath: "/clientes",
    },
    {
      role: "VENDEDOR" as const,
      forbiddenPath: "/admin",
      ownHomePath: "/clientes",
    },
    {
      role: "GERENTE" as const,
      forbiddenPath: "/financeiro",
      ownHomePath: "/painel",
    },
    {
      role: "GERENTE" as const,
      forbiddenPath: "/admin",
      ownHomePath: "/painel",
    },
    {
      role: "FINANCEIRO" as const,
      forbiddenPath: "/clientes",
      ownHomePath: "/financeiro",
    },
    {
      role: "FINANCEIRO" as const,
      forbiddenPath: "/painel",
      ownHomePath: "/financeiro",
    },
    {
      role: "FINANCEIRO" as const,
      forbiddenPath: "/admin",
      ownHomePath: "/financeiro",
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
        name: /voltar para minha página inicial/i,
      });
      expect(backLink).toHaveAttribute("href", ownHomePath);
    },
  );

  it("allows secondary permitted roles on shared portal routes", async () => {
    setupAuthMock(USERS.GERENTE);
    renderAppAt("/clientes");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
  });

  it("ends the session via Sair, calls POST /api/v1/auth/logout, and redirects to /entrar", async () => {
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
  });

  it("renders the not-found route", () => {
    setupAuthMock(null);

    renderAppAt("/missing-route");
    expect(
      screen.getByRole("heading", { name: "Página não encontrada" }),
    ).toBeInTheDocument();
  });
});
