import { focusManager, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { emptyCustomersHandler } from "./testing/customer-fixtures";

import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";

const API_BASE_URL = "http://localhost:3001";

const SELLER: AuthenticatedUser = {
  id: "00000000-0000-4000-8000-000000000010",
  nome: "Patrícia Lins",
  email: "patricia.lins@distrilux.dev",
  papel: "VENDEDOR",
  vendedorErp: "Patrícia Lins",
};

const ADMIN: AuthenticatedUser = {
  id: "00000000-0000-4000-8000-000000000030",
  nome: "Lucas Moura",
  email: "lucas.moura@distrilux.dev",
  papel: "ADMINISTRADOR",
  vendedorErp: null,
};

type Resource = "customers" | "products" | "receivables";

function statusBody({
  times = {},
  stale = [],
  oldest = "2026-11-30T14:50:00.000Z",
  erpUnavailable = false,
}: {
  times?: Partial<Record<Resource, string | null>>;
  stale?: Resource[];
  oldest?: string | null;
  erpUnavailable?: boolean;
} = {}) {
  const resources: Resource[] = ["customers", "products", "receivables"];
  return {
    resources: resources.map((resource) => ({
      resource,
      lastSuccessAt:
        resource in times
          ? (times[resource] ?? null)
          : "2026-11-30T14:50:00.000Z",
      stale: stale.includes(resource),
    })),
    oldestSuccessAt: oldest,
    lastRun: null,
    erpUnavailable,
  };
}

function runResource(resource: Resource, errorKind: string | null = null) {
  return {
    resource,
    mode: "incremental",
    ok: errorKind === null,
    read: 12,
    changed: 3,
    rejected: 0,
    errorKind,
  };
}

const RUNS = [
  {
    id: "run-2",
    startedAt: "2026-11-30T14:45:00.000Z",
    finishedAt: "2026-11-30T14:45:20.000Z",
    result: "partial",
    resources: [
      runResource("customers"),
      runResource("products"),
      runResource("receivables", "unavailable"),
    ],
  },
  {
    id: "run-1",
    startedAt: "2026-11-30T14:30:00.000Z",
    finishedAt: "2026-11-30T14:30:08.000Z",
    result: "success",
    resources: [
      runResource("customers"),
      runResource("products"),
      runResource("receivables"),
    ],
  },
];

function setup({
  user,
  status = statusBody(),
  statusFails = false,
  laterStatus,
}: {
  user: AuthenticatedUser;
  status?: ReturnType<typeof statusBody>;
  statusFails?: boolean;
  /** Returned from the second status request on. */
  laterStatus?: ReturnType<typeof statusBody>;
}) {
  const calls = { status: 0, runs: 0 };
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user }),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () => {
      calls.status += 1;
      if (statusFails) {
        return HttpResponse.json(
          { status: 500, title: "Internal Server Error" },
          { status: 500 },
        );
      }
      return HttpResponse.json(
        calls.status > 1 && laterStatus ? laterStatus : status,
      );
    }),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/runs`, () => {
      calls.runs += 1;
      return HttpResponse.json({ runs: RUNS });
    }),
    emptyCustomersHandler(),
  );
  return calls;
}

function renderAt(path: string) {
  const apiClient = createApiClient({
    baseUrl: API_BASE_URL,
    credentials: "include",
  });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ApiClientProvider client={apiClient}>
        <RouterProvider
          router={createMemoryRouter(routes, { initialEntries: [path] })}
        />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
}

const INDICATOR_TEXT =
  /Sincronizado com o ERP|ERP fora do ar · dados|Aguardando a primeira sincronização/;
const WARNING_TEXT = /podem estar desatualizados|ainda não foram sincronizados/;

describe("ERP sync status in the portal", () => {
  it("shows the oldest last success in Recife time in the top bar", async () => {
    setup({ user: SELLER });
    renderAt("/clientes");

    expect(
      (await screen.findAllByText("Sincronizado com o ERP às 11:50")).length,
    ).toBeGreaterThan(0);
  });

  it("shows the ERP outage with the time of the data and the offline notice", async () => {
    setup({
      user: SELLER,
      status: statusBody({
        times: {
          customers: "2026-11-30T12:00:00Z",
          products: "2026-11-30T12:00:00Z",
          receivables: "2026-11-30T12:00:00Z",
        },
        stale: ["customers", "products", "receivables"],
        oldest: "2026-11-30T12:00:00Z",
        erpUnavailable: true,
      }),
    });
    renderAt("/clientes");

    expect(
      (await screen.findAllByText("ERP fora do ar · dados das 09:00")).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText(
        /O ERP está fora do ar\. Você está vendo os últimos dados/,
      ),
    ).toBeInTheDocument();
  });

  it("waits for the first synchronization when a resource never synchronized", async () => {
    setup({
      user: SELLER,
      status: statusBody({
        times: { receivables: null },
        stale: ["receivables"],
        oldest: null,
      }),
    });
    renderAt("/clientes");

    expect(
      (
        await screen.findAllByText(
          "Aguardando a primeira sincronização com o ERP",
        )
      ).length,
    ).toBeGreaterThan(0);
  });

  it("shows no indicator and no warning when the status cannot be loaded", async () => {
    const calls = setup({ user: SELLER, statusFails: true });
    renderAt("/clientes");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(calls.status).toBeGreaterThan(0);
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByText(INDICATOR_TEXT)).not.toBeInTheDocument();
    expect(screen.queryByText(WARNING_TEXT)).not.toBeInTheDocument();
  });

  it("warns on Clientes when receivables are stale", async () => {
    setup({
      user: SELLER,
      status: statusBody({
        times: { receivables: "2026-11-30T12:00:00Z" },
        stale: ["receivables"],
        oldest: "2026-11-30T12:00:00Z",
      }),
    });
    renderAt("/clientes");

    expect(
      await screen.findByText(
        "Os dados de títulos podem estar desatualizados. Última sincronização às 09:00.",
      ),
    ).toBeInTheDocument();
  });

  it("does not warn on Usuários, which shows no ERP data", async () => {
    const calls = setup({
      user: ADMIN,
      status: statusBody({
        stale: ["customers", "products", "receivables"],
        oldest: "2026-11-30T12:00:00Z",
      }),
    });
    renderAt("/usuarios");

    expect(
      (await screen.findAllByText("Sincronizado com o ERP às 09:00")).length,
    ).toBeGreaterThan(0);
    expect(calls.status).toBeGreaterThan(0);
    expect(screen.queryByText(WARNING_TEXT)).not.toBeInTheDocument();
  });

  it("lists today's runs on the administrator's Synchronization screen", async () => {
    setup({ user: ADMIN });
    renderAt("/sync");

    const list = await screen.findByRole("list", {
      name: "Sincronizações de hoje",
    });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("11:45");
    expect(items[0]).toHaveTextContent("Parcial");
    expect(items[0]).toHaveTextContent("ERP fora do ar");
    expect(items[1]).toHaveTextContent("11:30");
    expect(items[1]).toHaveTextContent("Sucesso");
  });

  it("denies the Synchronization screen to a seller without requesting the runs", async () => {
    const calls = setup({ user: SELLER });
    renderAt("/sync");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Você não tem acesso a esta página",
      }),
    ).toBeInTheDocument();
    expect(calls.runs).toBe(0);
  });

  describe("refresh without keeping an idle session alive", () => {
    afterEach(() => {
      focusManager.setFocused(undefined);
      vi.useRealTimers();
    });

    it("makes no further status request while the screen stays idle", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const calls = setup({ user: SELLER });
      renderAt("/clientes");
      await screen.findAllByText("Sincronizado com o ERP às 11:50");
      const afterOpening = calls.status;

      await vi.advanceTimersByTimeAsync(5 * 60_000);

      expect(calls.status).toBe(afterOpening);
    });

    it("requests the status again when the user returns to the tab after a minute", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const calls = setup({
        user: SELLER,
        laterStatus: statusBody({
          oldest: "2026-11-30T12:00:00Z",
          erpUnavailable: true,
        }),
      });
      renderAt("/clientes");
      await screen.findAllByText("Sincronizado com o ERP às 11:50");
      const afterOpening = calls.status;

      await vi.advanceTimersByTimeAsync(61_000);
      expect(calls.status).toBe(afterOpening);

      focusManager.setFocused(false);
      focusManager.setFocused(true);

      expect(
        (await screen.findAllByText("ERP fora do ar · dados das 09:00")).length,
      ).toBeGreaterThan(0);
      expect(calls.status).toBe(afterOpening + 1);
    });
  });
});
