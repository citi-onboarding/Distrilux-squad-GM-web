import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { UserRole } from "@/features/auth/types/auth";
import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";
import {
  ACTIVE_PROFILE,
  BLOCKED_MESSAGE,
  BLOCKED_PROFILE,
  emptyCustomersHandler,
} from "./testing/customer-fixtures";
import {
  API_BASE_URL,
  emptyCustomerRiskHandlers,
  FRESH_SYNC_STATUS,
  TEST_USERS,
} from "./testing/portal-fixtures";

type ProfileAnswer = () => Response | Promise<Response>;

function renderProfile(
  role: UserRole,
  path: string,
  answer: ProfileAnswer = () => HttpResponse.json(ACTIVE_PROFILE),
  syncStatus: object = FRESH_SYNC_STATUS,
) {
  const requests: URL[] = [];
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json(syncStatus),
    ),
    emptyCustomersHandler(),
    ...emptyCustomerRiskHandlers(),
    http.get(`${API_BASE_URL}/api/v1/customers/:code`, ({ request }) => {
      requests.push(new URL(request.url));
      return answer();
    }),
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ApiClientProvider
        client={createApiClient({
          baseUrl: API_BASE_URL,
          credentials: "include",
        })}
      >
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
  return { router, requests };
}

function problem(status: number, detail: string) {
  return () => HttpResponse.json({ status, detail }, { status });
}

async function findProfileHeading(name = ACTIVE_PROFILE.legalName) {
  return screen.findByRole("heading", { level: 1, name });
}

function mainArea() {
  return screen.getByRole("main");
}

describe("customer profile", () => {
  it("identifies the customer with the time of the data", async () => {
    const { requests } = renderProfile("VENDEDOR", "/clientes/C0001");

    await findProfileHeading();
    const main = mainArea();

    expect(requests[0]?.pathname).toBe("/api/v1/customers/C0001");
    expect(within(main).getByText("Ativo")).toBeInTheDocument();
    expect(within(main).getByText("C0001")).toBeInTheDocument();
    expect(within(main).getByText("12.345.678/0001-90")).toBeInTheDocument();
    expect(within(main).getByText("Supermercado")).toBeInTheDocument();
    expect(within(main).getByText("Recife/PE")).toBeInTheDocument();
    expect(within(main).getByText("Patrícia Lins")).toBeInTheDocument();
    expect(
      within(main).getByText("Dados de 04/12/2026 18:49"),
    ).toBeInTheDocument();
    expect(
      within(main).getByRole("link", { name: "Clientes" }),
    ).toHaveAttribute("href", "/clientes");
  });

  it("says when the data was never synchronized", async () => {
    renderProfile("GERENTE", "/clientes/C0001", () =>
      HttpResponse.json({ ...ACTIVE_PROFILE, dataAsOf: null }),
    );

    await findProfileHeading();

    expect(
      screen.getByText("Dados ainda não sincronizados com o ERP."),
    ).toBeInTheDocument();
  });

  it("breaks the credit down in reais", async () => {
    renderProfile("FINANCEIRO", "/clientes/C0001");

    await findProfileHeading();
    const credit = screen.getByRole("region", { name: "Limite disponível" });

    expect(within(credit).getByText("R$ 50.000,00")).toBeInTheDocument();
    expect(within(credit).getByText("R$ 12.500,00")).toBeInTheDocument();
    expect(within(credit).getByText("R$ 3.200,00")).toBeInTheDocument();
    expect(within(credit).getByText("R$ 34.300,00")).toBeInTheDocument();
  });

  it("lists the overdue receivables", async () => {
    renderProfile("VENDEDOR", "/clientes/C0001");

    await findProfileHeading();
    const table = screen.getByRole("table", { name: /títulos vencidos/i });
    const row = within(table).getByRole("row", { name: /48211/ });

    expect(within(row).getByText("2/3")).toBeInTheDocument();
    expect(within(row).getByText("20/11/2026")).toBeInTheDocument();
    expect(within(row).getByText("14")).toBeInTheDocument();
    expect(within(row).getByText("R$ 3.200,00")).toBeInTheDocument();
  });

  it("says when there is no overdue receivable", async () => {
    renderProfile("VENDEDOR", "/clientes/C0003", () =>
      HttpResponse.json(BLOCKED_PROFILE),
    );

    await findProfileHeading(BLOCKED_PROFILE.legalName);

    expect(screen.getByText("Nenhum título vencido.")).toBeInTheDocument();
  });

  it("shows the empty portal orders, no risk, and no calls instead of the Sprint 3 blocks", async () => {
    renderProfile("VENDEDOR", "/clientes/C0001");

    await findProfileHeading();

    expect(
      screen.getByText("Nenhum pedido no portal ainda."),
    ).toBeInTheDocument();
    const risk = screen.getByRole("region", { name: "Risco de perda" });
    const calls = screen.getByRole("region", { name: "Ligações" });
    expect(
      await within(risk).findByText("Sem risco calculado para este cliente."),
    ).toBeInTheDocument();
    expect(
      await within(calls).findByText("Nenhuma ligação registrada."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
  });

  it("opens a new order for a customer that can order", async () => {
    renderProfile("VENDEDOR", "/clientes/C0001");

    await findProfileHeading();

    expect(screen.getByRole("link", { name: "Novo pedido" })).toHaveAttribute(
      "href",
      "/pedidos/novo?cliente=C0001",
    );
  });

  it("disables a new order with the reason from the API", async () => {
    renderProfile("VENDEDOR", "/clientes/C0003", () =>
      HttpResponse.json(BLOCKED_PROFILE),
    );

    await findProfileHeading(BLOCKED_PROFILE.legalName);
    const button = screen.getByRole("button", { name: "Novo pedido" });

    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription(BLOCKED_MESSAGE);
    expect(screen.getByText(BLOCKED_MESSAGE)).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Novo pedido" }),
    ).not.toBeInTheDocument();
  });

  it("refuses a customer of another portfolio", async () => {
    renderProfile(
      "VENDEDOR",
      "/clientes/C0009",
      problem(403, "Este registro é de outra carteira."),
    );

    expect(
      await screen.findByText("Este registro é de outra carteira."),
    ).toBeInTheDocument();
    expect(
      within(mainArea()).getByRole("link", { name: "Voltar para Clientes" }),
    ).toHaveAttribute("href", "/clientes");
    expect(
      screen.queryByRole("button", { name: "Tentar novamente" }),
    ).not.toBeInTheDocument();
  });

  it("says when the code is unknown", async () => {
    renderProfile(
      "GERENTE",
      "/clientes/C9999",
      problem(404, "Cliente não encontrado."),
    );

    expect(
      await screen.findByText("Cliente não encontrado."),
    ).toBeInTheDocument();
    expect(
      within(mainArea()).getByRole("link", { name: "Voltar para Clientes" }),
    ).toHaveAttribute("href", "/clientes");
  });

  it("offers a retry when the profile fails", async () => {
    const user = userEvent.setup();
    let calls = 0;
    renderProfile("VENDEDOR", "/clientes/C0001", () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json({ status: 500 }, { status: 500 })
        : HttpResponse.json(ACTIVE_PROFILE);
    });

    expect(
      await screen.findByText("Não foi possível carregar este cliente."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    await findProfileHeading();
    expect(calls).toBe(2);
  });

  it("shows a loading state while the profile loads", async () => {
    renderProfile("VENDEDOR", "/clientes/C0001", async () => {
      await delay("infinite");
      return HttpResponse.json(ACTIVE_PROFILE);
    });

    expect(
      await screen.findByText("Carregando cliente..."),
    ).toBeInTheDocument();
  });

  it("warns when the customer data is outdated", async () => {
    renderProfile("VENDEDOR", "/clientes/C0001", undefined, {
      ...FRESH_SYNC_STATUS,
      resources: FRESH_SYNC_STATUS.resources.map((resource) =>
        resource.resource === "receivables"
          ? {
              ...resource,
              lastSuccessAt: "2026-11-30T12:00:00.000Z",
              stale: true,
            }
          : resource,
      ),
      oldestSuccessAt: "2026-11-30T12:00:00.000Z",
    });

    await findProfileHeading();

    expect(
      screen.getByText(
        "Os dados de títulos podem estar desatualizados. Última sincronização às 09:00.",
      ),
    ).toBeInTheDocument();
  });

  it("denies the profile to a role outside Clientes", async () => {
    const { requests } = renderProfile("ADMINISTRADOR", "/clientes/C0001");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(requests).toHaveLength(0);
  });

  describe("on-demand refresh from the ERP", () => {
    it("disables the button while refreshing and displays the updated profile, receivables, and timestamp", async () => {
      const user = userEvent.setup();
      let resolveRefresh: ((response: Response) => void) | undefined;
      const refreshedPaths: string[] = [];
      renderProfile("VENDEDOR", "/clientes/C0001");
      server.use(
        http.post(
          `${API_BASE_URL}/api/v1/customers/:code/refresh`,
          ({ request }) => {
            refreshedPaths.push(new URL(request.url).pathname);
            return new Promise<Response>((resolve) => {
              resolveRefresh = resolve;
            });
          },
        ),
      );
      await findProfileHeading();

      await user.click(
        screen.getByRole("button", { name: "Atualizar do ERP" }),
      );
      expect(
        await screen.findByRole("button", { name: "Atualizando..." }),
      ).toBeDisabled();

      resolveRefresh?.(
        HttpResponse.json({
          ...ACTIVE_PROFILE,
          credit: {
            ...ACTIVE_PROFILE.credit,
            limitCents: 7_500_000,
            availableCents: 6_250_000,
            overdueCents: 0,
          },
          overdueReceivables: [],
          dataAsOf: "2026-12-11T14:18:00.000Z",
        }),
      );

      expect(
        await screen.findByText(
          "Dados atualizados do ERP em 11/12/2026 11:18.",
        ),
      ).toBeInTheDocument();
      expect(screen.getByText("Dados de 11/12/2026 11:18")).toBeInTheDocument();
      expect(screen.getByText("R$ 75.000,00")).toBeInTheDocument();
      expect(screen.getByText("Nenhum título vencido.")).toBeInTheDocument();
      expect(refreshedPaths).toEqual(["/api/v1/customers/C0001/refresh"]);
    });

    it("invalidates cached customer list queries after a successful refresh", async () => {
      const user = userEvent.setup();
      let listCalls = 0;
      const queryClient = createQueryClient();
      queryClient.setQueryData(
        ["customers", "list", { busca: "", pagina: 1 }],
        { customers: [], total: 0, page: 1, pageSize: 50 },
      );
      server.use(
        http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
          HttpResponse.json({ user: TEST_USERS.VENDEDOR }),
        ),
        http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
          HttpResponse.json(FRESH_SYNC_STATUS),
        ),
        http.get(`${API_BASE_URL}/api/v1/customers`, () => {
          listCalls += 1;
          return HttpResponse.json({
            customers: [],
            total: 0,
            page: 1,
            pageSize: 50,
          });
        }),
        ...emptyCustomerRiskHandlers(),
        http.get(`${API_BASE_URL}/api/v1/customers/:code`, () =>
          HttpResponse.json(ACTIVE_PROFILE),
        ),
        http.post(`${API_BASE_URL}/api/v1/customers/:code/refresh`, () =>
          HttpResponse.json({
            ...ACTIVE_PROFILE,
            dataAsOf: "2026-12-11T14:18:00.000Z",
          }),
        ),
      );
      const router = createMemoryRouter(routes, {
        initialEntries: ["/clientes/C0001"],
      });
      render(
        <QueryClientProvider client={queryClient}>
          <ApiClientProvider
            client={createApiClient({
              baseUrl: API_BASE_URL,
              credentials: "include",
            })}
          >
            <RouterProvider router={router} />
          </ApiClientProvider>
        </QueryClientProvider>,
      );
      await findProfileHeading();

      await user.click(
        screen.getByRole("button", { name: "Atualizar do ERP" }),
      );
      await screen.findByText("Dados de 11/12/2026 11:18");
      await user.click(
        within(mainArea()).getByRole("link", { name: "Clientes" }),
      );
      await screen.findByRole("heading", { level: 1, name: "Clientes" });

      expect(listCalls).toBe(1);
    });

    it("alerts on 429 ERP usage limit while preserving the previous profile and timestamp", async () => {
      const user = userEvent.setup();
      renderProfile("VENDEDOR", "/clientes/C0001");
      server.use(
        http.post(`${API_BASE_URL}/api/v1/customers/:code/refresh`, () =>
          HttpResponse.json(
            {
              type: "https://distrilux.dev/problems/erp-rate-limited",
              status: 429,
              title: "Too Many Requests",
            },
            { status: 429 },
          ),
        ),
      );
      await findProfileHeading();

      await user.click(
        screen.getByRole("button", { name: "Atualizar do ERP" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "O ERP atingiu o limite de uso. Não foi possível atualizar agora. Mostrando dados de 04/12/2026 18:49.",
      );
      expect(screen.getByText("Dados de 04/12/2026 18:49")).toBeInTheDocument();
      expect(screen.getByText("R$ 50.000,00")).toBeInTheDocument();
    });

    it("alerts on 503 ERP outage with the US-003 message while preserving the previous data and timestamp", async () => {
      const user = userEvent.setup();
      renderProfile("GERENTE", "/clientes/C0001");
      server.use(
        http.post(`${API_BASE_URL}/api/v1/customers/:code/refresh`, () =>
          HttpResponse.json(
            {
              type: "https://distrilux.dev/problems/erp-unavailable",
              status: 503,
              title: "Service Unavailable",
            },
            { status: 503 },
          ),
        ),
      );
      await findProfileHeading();

      await user.click(
        screen.getByRole("button", { name: "Atualizar do ERP" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Não foi possível atualizar agora. Mostrando dados de 04/12/2026 18:49.",
      );
      expect(screen.getByText("Dados de 04/12/2026 18:49")).toBeInTheDocument();
      expect(screen.getByText("R$ 50.000,00")).toBeInTheDocument();
    });

    it("alerts cleanly on network failure when dataAsOf is null", async () => {
      const user = userEvent.setup();
      renderProfile("FINANCEIRO", "/clientes/C0001", () =>
        HttpResponse.json({ ...ACTIVE_PROFILE, dataAsOf: null }),
      );
      server.use(
        http.post(`${API_BASE_URL}/api/v1/customers/:code/refresh`, () =>
          HttpResponse.error(),
        ),
      );
      await findProfileHeading();

      await user.click(
        screen.getByRole("button", { name: "Atualizar do ERP" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Não foi possível atualizar agora. Os dados ainda não foram sincronizados com o ERP.",
      );
    });

    it("replaces the profile with the portfolio refusal when refresh answers 403", async () => {
      const user = userEvent.setup();
      renderProfile("VENDEDOR", "/clientes/C0001");
      server.use(
        http.post(`${API_BASE_URL}/api/v1/customers/:code/refresh`, () =>
          HttpResponse.json(
            {
              status: 403,
              title: "Forbidden",
              detail: "Este registro é de outra carteira.",
            },
            { status: 403 },
          ),
        ),
      );
      await findProfileHeading();

      await user.click(
        screen.getByRole("button", { name: "Atualizar do ERP" }),
      );

      expect(
        await screen.findByText("Este registro é de outra carteira."),
      ).toBeInTheDocument();
      expect(
        within(mainArea()).getByRole("link", { name: "Voltar para Clientes" }),
      ).toHaveAttribute("href", "/clientes");
      expect(screen.queryByText("R$ 50.000,00")).not.toBeInTheDocument();
    });
  });
});
