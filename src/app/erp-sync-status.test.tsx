import { focusManager, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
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

const MANAGER: AuthenticatedUser = {
  id: "00000000-0000-4000-8000-000000000020",
  nome: "Fernanda Cavalcanti",
  email: "fernanda.cavalcanti@distrilux.dev",
  papel: "GERENTE",
  vendedorErp: null,
};

const FINANCE: AuthenticatedUser = {
  id: "00000000-0000-4000-8000-000000000021",
  nome: "Sérgio Barros",
  email: "sergio.barros@distrilux.dev",
  papel: "FINANCEIRO",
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

  describe("manual incremental synchronization trigger", () => {
    it("allows a commercial manager to open /sync and view today's runs", async () => {
      setup({ user: MANAGER });
      renderAt("/sync");

      const list = await screen.findByRole("list", {
        name: "Sincronizações de hoje",
      });
      expect(within(list).getAllByRole("listitem")).toHaveLength(2);
      expect(
        screen.getByRole("button", { name: "Sincronizar agora" }),
      ).toBeEnabled();
    });

    it("denies /sync to finance without requesting the runs", async () => {
      const calls = setup({ user: FINANCE });
      renderAt("/sync");

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Você não tem acesso a esta página",
        }),
      ).toBeInTheDocument();
      expect(calls.runs).toBe(0);
    });

    it("disables the button while running and shows the updated time, status, and new run on success", async () => {
      const user = userEvent.setup();
      let resolvePost: ((response: Response) => void) | undefined;
      const newRun = {
        id: "run-3",
        startedAt: "2026-11-30T15:11:55.000Z",
        finishedAt: "2026-11-30T15:12:00.000Z",
        result: "success",
        resources: [
          runResource("customers"),
          runResource("products"),
          runResource("receivables"),
        ],
      };
      let currentRuns = RUNS;
      setup({
        user: ADMIN,
        status: statusBody({ oldest: "2026-11-30T14:50:00.000Z" }),
      });
      server.use(
        http.get(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
          HttpResponse.json({ runs: currentRuns }),
        ),
        http.post(`${API_BASE_URL}/api/v1/erp-sync/runs`, () => {
          return new Promise<Response>((resolve) => {
            resolvePost = resolve;
          });
        }),
      );
      renderAt("/sync");

      const button = await screen.findByRole("button", {
        name: "Sincronizar agora",
      });
      await user.click(button);

      expect(
        await screen.findByRole("button", { name: "Sincronizando..." }),
      ).toBeDisabled();

      currentRuns = [newRun, ...RUNS];
      resolvePost?.(
        HttpResponse.json({
          run: newRun,
          status: statusBody({
            times: {
              customers: "2026-11-30T15:12:00.000Z",
              products: "2026-11-30T15:12:00.000Z",
              receivables: "2026-11-30T15:12:00.000Z",
            },
            oldest: "2026-11-30T15:12:00.000Z",
          }),
        }),
      );

      expect(
        await screen.findByText(
          "Sincronização concluída. Dados atualizados às 12:12.",
        ),
      ).toBeInTheDocument();
      expect(
        (await screen.findAllByText("Sincronizado com o ERP às 12:12")).length,
      ).toBeGreaterThan(0);
      const list = screen.getByRole("list", { name: "Sincronizações de hoje" });
      expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    });

    it("warns with the failed resource name on partial manual synchronization", async () => {
      const user = userEvent.setup();
      const partialRun = {
        id: "run-partial",
        startedAt: "2026-11-30T15:11:55.000Z",
        finishedAt: "2026-11-30T15:12:00.000Z",
        result: "partial",
        resources: [
          runResource("customers"),
          runResource("products"),
          runResource("receivables", "unavailable"),
        ],
      };
      setup({
        user: MANAGER,
        status: statusBody({ oldest: "2026-11-30T14:50:00.000Z" }),
      });
      server.use(
        http.post(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
          HttpResponse.json({
            run: partialRun,
            status: statusBody({ oldest: "2026-11-30T14:50:00.000Z" }),
          }),
        ),
      );
      renderAt("/sync");

      await user.click(
        await screen.findByRole("button", { name: "Sincronizar agora" }),
      );

      expect(
        await screen.findByText(/parcialmente.*títulos/i),
      ).toBeInTheDocument();
    });

    it("explains when to try again on 429 manual cooldown and keeps the previous time", async () => {
      const user = userEvent.setup();
      setup({
        user: ADMIN,
        status: statusBody({ oldest: "2026-11-30T14:50:00.000Z" }),
      });
      server.use(
        http.post(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
          HttpResponse.json(
            {
              type: "https://distrilux.dev/problems/erp-sync-cooldown",
              title: "Too Many Requests",
              status: 429,
              detail:
                "Uma sincronização manual foi iniciada há menos de 5 minutos. Tente novamente às 11:55.",
              retryAfterAt: "2026-11-30T14:55:00.000Z",
            },
            {
              status: 429,
              headers: { "Content-Type": "application/problem+json" },
            },
          ),
        ),
      );
      renderAt("/sync");
      await screen.findAllByText("Sincronizado com o ERP às 11:50");

      await user.click(
        screen.getByRole("button", { name: "Sincronizar agora" }),
      );

      expect(
        await screen.findByText(
          "Uma sincronização manual foi iniciada há menos de 5 minutos. Tente novamente às 11:55.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getAllByText("Sincronizado com o ERP às 11:50").length,
      ).toBeGreaterThan(0);
    });

    it("informs the user on 409 conflict without losing the previous time", async () => {
      const user = userEvent.setup();
      setup({
        user: ADMIN,
        status: statusBody({ oldest: "2026-11-30T14:50:00.000Z" }),
      });
      server.use(
        http.post(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
          HttpResponse.json(
            {
              status: 409,
              title: "Conflict",
              detail: "Já existe uma sincronização com o ERP em andamento.",
            },
            { status: 409 },
          ),
        ),
      );
      renderAt("/sync");
      await screen.findAllByText("Sincronizado com o ERP às 11:50");

      await user.click(
        screen.getByRole("button", { name: "Sincronizar agora" }),
      );

      expect(
        await screen.findByText(
          "Já existe uma sincronização com o ERP em andamento. Aguarde a conclusão.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getAllByText("Sincronizado com o ERP às 11:50").length,
      ).toBeGreaterThan(0);
    });

    it("alerts on ERP 429 usage limit, keeps the previous time, and refreshes today's runs", async () => {
      const user = userEvent.setup();
      const calls = setup({
        user: ADMIN,
        status: statusBody({ oldest: "2026-11-30T14:50:00.000Z" }),
      });
      server.use(
        http.post(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
          HttpResponse.json(
            {
              type: "https://distrilux.dev/problems/erp-rate-limited",
              status: 429,
              title: "Too Many Requests",
              detail: "Limite do ERP atingido.",
            },
            { status: 429 },
          ),
        ),
      );
      renderAt("/sync");
      await screen.findByRole("list", { name: "Sincronizações de hoje" });
      const initialRunCalls = calls.runs;

      await user.click(
        screen.getByRole("button", { name: "Sincronizar agora" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Não foi possível atualizar agora porque o ERP atingiu o limite de uso. Mantendo dados das 11:50.",
      );
      expect(
        screen.getAllByText("Sincronizado com o ERP às 11:50").length,
      ).toBeGreaterThan(0);
      await waitFor(() => {
        expect(calls.runs).toBeGreaterThan(initialRunCalls);
      });
    });

    it("alerts on 503 ERP outage, keeps the previous time, and refreshes today's runs", async () => {
      const user = userEvent.setup();
      const calls = setup({
        user: ADMIN,
        status: statusBody({ oldest: "2026-11-30T14:50:00.000Z" }),
      });
      server.use(
        http.post(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
          HttpResponse.json(
            {
              type: "https://distrilux.dev/problems/erp-unavailable",
              status: 503,
              title: "Service Unavailable",
              detail: "ERP fora do ar.",
            },
            { status: 503 },
          ),
        ),
      );
      renderAt("/sync");
      await screen.findByRole("list", { name: "Sincronizações de hoje" });
      const initialRunCalls = calls.runs;

      await user.click(
        screen.getByRole("button", { name: "Sincronizar agora" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Não foi possível atualizar agora. Mantendo dados das 11:50.",
      );
      expect(
        screen.getAllByText("Sincronizado com o ERP às 11:50").length,
      ).toBeGreaterThan(0);
      await waitFor(() => {
        expect(calls.runs).toBeGreaterThan(initialRunCalls);
      });
    });

    it("alerts on network outage, keeps the previous time, and refreshes today's runs", async () => {
      const user = userEvent.setup();
      const calls = setup({
        user: ADMIN,
        status: statusBody({ oldest: "2026-11-30T14:50:00.000Z" }),
      });
      server.use(
        http.post(`${API_BASE_URL}/api/v1/erp-sync/runs`, async () => {
          await delay(10);
          return HttpResponse.error();
        }),
      );
      renderAt("/sync");
      await screen.findByRole("list", { name: "Sincronizações de hoje" });
      await screen.findAllByText("Sincronizado com o ERP às 11:50");
      const initialRunCalls = calls.runs;

      await user.click(
        screen.getByRole("button", { name: "Sincronizar agora" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Não foi possível atualizar agora. Mantendo dados das 11:50.",
      );
      expect(
        screen.getAllByText("Sincronizado com o ERP às 11:50").length,
      ).toBeGreaterThan(0);
      await waitFor(() => {
        expect(calls.runs).toBeGreaterThan(initialRunCalls);
      });
    });
  });
});

describe("ERP lines on the Synchronization screen", () => {
  function lanes() {
    const region = screen.getByRole("region", { name: "Linhas do ERP" });
    return within(region).getAllByRole("listitem");
  }

  function laneTexts() {
    return lanes().map((item) => item.textContent);
  }

  it("shows one line per resource with the last run's mode and counts, and where its data stands", async () => {
    setup({
      user: ADMIN,
      status: statusBody({
        times: {
          customers: "2026-11-30T14:50:00.000Z",
          products: "2026-11-30T13:00:00.000Z",
          receivables: null,
        },
        stale: ["products"],
      }),
    });
    renderAt("/sync");

    await screen.findByRole("region", { name: "Linhas do ERP" });
    await waitFor(() =>
      expect(laneTexts()).toEqual([
        "ClientesIncremental12 lidos · 3 alterados" + "dados de 11:50",
        "ProdutosIncremental12 lidos · 3 alterados" +
          "Desatualizado · dados de 10:00",
        "TítulosIncremental12 lidos · 3 alterados" + "Nunca sincronizado",
      ]),
    );
  });

  it("says ERP indisponível on every line when the ERP is down", async () => {
    setup({ user: ADMIN, status: statusBody({ erpUnavailable: true }) });
    renderAt("/sync");

    await screen.findByRole("region", { name: "Linhas do ERP" });
    await waitFor(() =>
      expect(laneTexts().map((text) => text?.split("alterados")[1])).toEqual([
        "ERP indisponível · dados de 11:50",
        "ERP indisponível · dados de 11:50",
        "ERP indisponível · dados de 11:50",
      ]),
    );
  });

  it("ends the lines in an ERP tower and a Portal bolt, the Portal lit when every line is up to date", async () => {
    setup({ user: ADMIN });
    renderAt("/sync");

    const region = await screen.findByRole("region", {
      name: "Linhas do ERP",
    });
    const erp = region.querySelector("[data-sync-node='erp']");
    const portal = region.querySelector("[data-sync-node='portal']");
    expect(erp?.querySelector("[data-node-icon='tower']")).not.toBeNull();
    expect(erp).toHaveTextContent(
      "ERPFonte de clientes, produtos, preços e títulos",
    );
    expect(portal?.querySelector("[data-node-icon='bolt']")).not.toBeNull();
    expect(portal).toHaveTextContent("PortalEm dia · às 11:50");
    expect(portal).toHaveAttribute("data-lit", "true");
  });

  it("counts the lines up to date on the Portal when some are not", async () => {
    setup({ user: ADMIN, status: statusBody({ stale: ["products"] }) });
    renderAt("/sync");

    const region = await screen.findByRole("region", {
      name: "Linhas do ERP",
    });
    const portal = region.querySelector("[data-sync-node='portal']");
    expect(portal).toHaveTextContent("Portal2 de 3 em dia");
    expect(portal).toHaveAttribute("data-lit", "false");
  });

  it("runs two pulses on every up-to-date line, none on the others", async () => {
    setup({ user: ADMIN, status: statusBody({ stale: ["products"] }) });
    renderAt("/sync");

    await screen.findByRole("region", { name: "Linhas do ERP" });
    const pulses = lanes().map(
      (lane) => lane.querySelectorAll("[data-cable-pulse]").length,
    );
    expect(pulses).toEqual([2, 0, 2]);
    for (const pulse of document.querySelectorAll("[data-cable-pulse]")) {
      expect(pulse).toHaveAttribute("pathLength", "100");
    }
  });

  it("charges every line while a manual sync is pending, then returns to its state", async () => {
    const user = userEvent.setup();
    setup({ user: ADMIN, status: statusBody({ stale: ["products"] }) });
    let finish: () => void = () => undefined;
    server.use(
      http.post(
        `${API_BASE_URL}/api/v1/erp-sync/runs`,
        () =>
          new Promise<Response>((resolve) => {
            finish = () =>
              resolve(
                HttpResponse.json(
                  { status: 503, title: "Service Unavailable" },
                  { status: 503 },
                ),
              );
          }),
      ),
    );
    renderAt("/sync");
    const region = await screen.findByRole("region", {
      name: "Linhas do ERP",
    });

    await user.click(screen.getByRole("button", { name: "Sincronizar agora" }));

    await waitFor(() =>
      expect(lanes().map((lane) => lane.dataset.cable)).toEqual([
        "work",
        "work",
        "work",
      ]),
    );
    expect(region.querySelectorAll("[data-cable-pulse]")).toHaveLength(6);
    expect(region.querySelector("[data-sync-node='portal']")).toHaveTextContent(
      "PortalRecebendo dados…",
    );
    expect(laneTexts().every((text) => text?.endsWith("recebendo…"))).toBe(
      true,
    );

    finish();
    await waitFor(() =>
      expect(lanes().map((lane) => lane.dataset.cable)).toEqual([
        "ok",
        "stale",
        "ok",
      ]),
    );
  });

  describe("cooldown ring", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    function cooldownAnswer(retryAfterAt?: string) {
      return HttpResponse.json(
        {
          type: retryAfterAt
            ? "https://distrilux.dev/problems/erp-sync-cooldown"
            : "https://distrilux.dev/problems/erp-rate-limited",
          title: "Too Many Requests",
          status: 429,
          ...(retryAfterAt ? { retryAfterAt } : {}),
        },
        {
          status: 429,
          headers: { "Content-Type": "application/problem+json" },
        },
      );
    }

    it("keeps the button disabled with a ring until retryAfterAt, then enables it", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(new Date("2026-11-30T15:00:00.000Z"));
      const user = userEvent.setup({
        advanceTimers: (ms) => vi.advanceTimersByTime(ms),
      });
      setup({ user: ADMIN });
      server.use(
        http.post(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
          cooldownAnswer("2026-11-30T15:05:00.000Z"),
        ),
      );
      renderAt("/sync");

      await user.click(
        await screen.findByRole("button", { name: "Sincronizar agora" }),
      );

      expect(await screen.findByText("Liberado às 12:05")).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Sincronizar agora" }),
      ).toBeDisabled();
      expect(document.querySelector("[data-cooldown-ring]")).not.toBeNull();

      await act(() => vi.advanceTimersByTimeAsync(5 * 60_000));

      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Sincronizar agora" }),
        ).toBeEnabled(),
      );
      expect(screen.queryByText("Liberado às 12:05")).not.toBeInTheDocument();
      expect(document.querySelector("[data-cooldown-ring]")).toBeNull();
    });

    it("empties the ring as the retry time approaches", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(new Date("2026-11-30T15:00:00.000Z"));
      const user = userEvent.setup({
        advanceTimers: (ms) => vi.advanceTimersByTime(ms),
      });
      setup({ user: ADMIN });
      server.use(
        http.post(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
          cooldownAnswer("2026-11-30T15:05:00.000Z"),
        ),
      );
      renderAt("/sync");
      await user.click(
        await screen.findByRole("button", { name: "Sincronizar agora" }),
      );
      await screen.findByText("Liberado às 12:05");
      const arc = () =>
        Number(
          document
            .querySelector("[data-cooldown-ring] [data-arc]")
            ?.getAttribute("stroke-dashoffset"),
        );
      const start = arc();

      await act(() => vi.advanceTimersByTimeAsync(150_000));

      expect(arc()).toBeGreaterThan(start);
      expect(arc()).toBeCloseTo(50, 0);
    });

    it("shows no ring when the 429 has no retry time", async () => {
      const user = userEvent.setup();
      setup({ user: ADMIN });
      server.use(
        http.post(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
          cooldownAnswer(),
        ),
      );
      renderAt("/sync");

      await user.click(
        await screen.findByRole("button", { name: "Sincronizar agora" }),
      );

      await screen.findByText(/limite de uso/);
      expect(
        screen.getByRole("button", { name: "Sincronizar agora" }),
      ).toBeEnabled();
      expect(document.querySelector("[data-cooldown-ring]")).toBeNull();
    });
  });
});
