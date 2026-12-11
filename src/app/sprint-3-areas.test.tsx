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
  emptyFinanceQueueHandler,
  emptyUsersHandler,
  FRESH_SYNC_STATUS,
  TEST_USERS,
} from "./testing/portal-fixtures";

function renderAs(
  role: AuthenticatedUser["papel"],
  path: string,
  syncStatus: object = FRESH_SYNC_STATUS,
) {
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json(syncStatus),
    ),
    emptyFinanceQueueHandler(),
    emptyUsersHandler(),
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

describe("retired Sprint 3 placeholder screens", () => {
  it.each([
    { role: "VENDEDOR" as const, path: "/pedidos", title: "Meus pedidos" },
    { role: "FINANCEIRO" as const, path: "/pedidos", title: "Pedidos" },
    { role: "FINANCEIRO" as const, path: "/fila", title: "Fila do financeiro" },
    { role: "ADMINISTRADOR" as const, path: "/usuarios", title: "Usuários" },
  ])(
    "$role sees the real screen of $path without provisional or Sprint 3 badges",
    async ({ role, path, title }) => {
      renderAs(role, path);

      expect(
        await screen.findByRole("heading", { level: 1, name: title }),
      ).toBeInTheDocument();
      expect(screen.queryByText("Área provisória")).not.toBeInTheDocument();
      expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
      expect(
        screen.queryByText(
          "Cadastrar acessos. Nesta sprint, os acessos são criados pela equipe.",
        ),
      ).not.toBeInTheDocument();
    },
  );

  it("shows no outdated-data warning on /usuarios even when ERP resources are stale", async () => {
    renderAs("ADMINISTRADOR", "/usuarios", {
      ...FRESH_SYNC_STATUS,
      resources: FRESH_SYNC_STATUS.resources.map((resource) => ({
        ...resource,
        lastSuccessAt: "2026-11-30T12:00:00.000Z",
        stale: true,
      })),
      oldestSuccessAt: "2026-11-30T12:00:00.000Z",
    });

    expect(
      await screen.findByRole("heading", { level: 1, name: "Usuários" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
    expect(
      (await screen.findAllByText("Sincronizado com o ERP às 09:00")).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText(/podem estar desatualizados/),
    ).not.toBeInTheDocument();
  });
});
