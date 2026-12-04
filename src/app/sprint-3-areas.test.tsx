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

function renderAs(role: AuthenticatedUser["papel"], path: string) {
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: USERS[role] }),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json({
        resources: ["customers", "products", "receivables"].map((resource) => ({
          resource,
          lastSuccessAt: "2026-11-30T14:50:00.000Z",
          stale: false,
        })),
        oldestSuccessAt: "2026-11-30T14:50:00.000Z",
        lastRun: null,
        erpUnavailable: false,
      }),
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
});
