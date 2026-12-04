import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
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
  FRESH_SYNC_STATUS,
  TEST_USERS,
} from "./testing/portal-fixtures";

const USERS = TEST_USERS;

function renderAs(
  role: AuthenticatedUser["papel"],
  path: string,
  syncStatus: object = FRESH_SYNC_STATUS,
) {
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: USERS[role] }),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json(syncStatus),
    ),
  );
  const queryClient = createQueryClient();
  const apiClient = createApiClient({
    baseUrl: API_BASE_URL,
    credentials: "include",
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });

  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={apiClient}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
}

describe("areas that arrive in Sprint 3", () => {
  it.each([
    {
      role: "VENDEDOR" as const,
      path: "/risco",
      title: "Clientes em risco",
      sentence: "Lista de risco e registro da ligação.",
    },
    {
      role: "GERENTE" as const,
      path: "/risco",
      title: "Clientes em risco",
      sentence: "Clientes com risco alto e quem ligou.",
    },
    {
      role: "GERENTE" as const,
      path: "/painel",
      title: "Painel do comercial",
      sentence: "Faturamento da semana, atrasos e evolução mensal.",
    },
    {
      role: "FINANCEIRO" as const,
      path: "/painel",
      title: "Painel do comercial",
      sentence: "Faturamento da semana, atrasos e evolução mensal.",
    },
    {
      role: "VENDEDOR" as const,
      path: "/importar",
      title: "Triagem de documentos",
      sentence: "O agente lê os PDFs dos clientes.",
    },
    {
      role: "GERENTE" as const,
      path: "/contratos",
      title: "Contratos e avisos",
      sentence: "Contratos e avisos de renovação.",
    },
    {
      role: "FINANCEIRO" as const,
      path: "/fila",
      title: "Fila do financeiro",
      sentence: "Aprovar ou recusar pedidos barrados.",
    },
    {
      role: "ADMINISTRADOR" as const,
      path: "/usuarios",
      title: "Usuários",
      sentence:
        "Cadastrar acessos. Nesta sprint, os acessos são criados pela equipe.",
    },
    {
      role: "ADMINISTRADOR" as const,
      path: "/carga",
      title: "Carga do histórico",
      sentence:
        "Os dados do histórico já entram no banco; a tela do relatório vem depois.",
    },
  ])(
    "$role sees $path arriving in Sprint 3 with its sentence",
    async ({ role, path, title, sentence }) => {
      renderAs(role, path);

      expect(
        await screen.findByRole("heading", { level: 1, name: title }),
      ).toBeInTheDocument();
      expect(screen.getAllByText("Chega na Sprint 3").length).toBeGreaterThan(
        0,
      );
      expect(screen.getByText(sentence)).toBeInTheDocument();
      expect(screen.queryByText("Área provisória")).not.toBeInTheDocument();
    },
  );

  it.each([
    { role: "VENDEDOR" as const, path: "/pedidos", title: "Meus pedidos" },
    { role: "FINANCEIRO" as const, path: "/clientes", title: "Clientes" },
  ])(
    "$role keeps the provisional state on $path, which arrives in this sprint",
    async ({ role, path, title }) => {
      renderAs(role, path);

      expect(
        await screen.findByRole("heading", { level: 1, name: title }),
      ).toBeInTheDocument();
      expect(screen.getByText("Área provisória")).toBeInTheDocument();
      expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
    },
  );

  it("shows no outdated-data warning on an area that shows no data yet", async () => {
    renderAs("GERENTE", "/painel", {
      ...FRESH_SYNC_STATUS,
      resources: FRESH_SYNC_STATUS.resources.map((resource) => ({
        ...resource,
        lastSuccessAt: "2026-11-30T12:00:00.000Z",
        stale: true,
      })),
      oldestSuccessAt: "2026-11-30T12:00:00.000Z",
    });

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Painel do comercial",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Chega na Sprint 3").length).toBeGreaterThan(0);
    // The status has loaded: the top bar shows its time.
    expect(
      (await screen.findAllByText("Sincronizado com o ERP às 09:00")).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText(/podem estar desatualizados/),
    ).not.toBeInTheDocument();
  });
});
