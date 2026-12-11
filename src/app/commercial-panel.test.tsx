import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { UserRole } from "@/features/auth/types/auth";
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

// Wednesday 2026-12-09, 12:00 in Recife (UTC−3).
const NOW = new Date("2026-12-09T15:00:00.000Z");

type Row = { currentCents: number; previousCents: number };

function weekBody({
  from = "2026-12-07",
  to = "2026-12-09",
  previousFrom = "2026-11-30",
  previousTo = "2026-12-02",
  invoicedCents = 112_500,
  previousCents = 100_000,
  bySeller = [
    { sellerName: "Ana Lúcia", currentCents: 150_000, previousCents: 0 },
    { sellerName: "Bruno", currentCents: 0, previousCents: 70_000 },
  ] as (Row & { sellerName: string | null })[],
  byState = [
    { state: "PE", currentCents: 95_000, previousCents: 70_000 },
    { state: "PB", currentCents: 50_000, previousCents: 0 },
  ] as (Row & { state: string | null })[],
  overdueCustomers = 3,
  dataAsOf = "2026-12-09T13:00:00.000Z" as string | null,
} = {}) {
  return {
    currentWeek: { from, to, invoicedCents },
    previousWeek: {
      from: previousFrom,
      to: previousTo,
      invoicedCents: previousCents,
    },
    bySeller,
    byState,
    overdueCustomers,
    dataAsOf,
  };
}

const OVERDUE_CUSTOMERS = [
  {
    code: "C0001",
    legalName: "Elétrica Fictícia Um",
    sellerName: "Bruno",
    state: "PE",
    overdueCents: 160_000,
    overdueReceivables: 2,
    oldestDueOn: "2026-11-09",
    daysOverdue: 30,
  },
  {
    code: "C0050",
    legalName: null,
    sellerName: null,
    state: null,
    overdueCents: 20_000,
    overdueReceivables: 1,
    oldestDueOn: "2026-12-08",
    daysOverdue: 1,
  },
];

function overdueBody(customers = OVERDUE_CUSTOMERS) {
  return {
    customers,
    totalOverdueCents: customers.reduce((sum, c) => sum + c.overdueCents, 0),
    sellers: ["Ana Lúcia", "Bruno"],
    dataAsOf: "2026-12-09T13:00:00.000Z",
  };
}

type Month = {
  month: string;
  historyCents: number;
  erpCents: number;
  totalCents: number;
  partial: boolean;
};

const MONTHS: Month[] = [
  {
    month: "2025-03",
    historyCents: 100_000,
    erpCents: 0,
    totalCents: 100_000,
    partial: false,
  },
  {
    month: "2026-10",
    historyCents: 30_000,
    erpCents: 52_000,
    totalCents: 82_000,
    partial: false,
  },
  {
    month: "2026-11",
    historyCents: 0,
    erpCents: 260_000,
    totalCents: 260_000,
    partial: false,
  },
  {
    month: "2026-12",
    historyCents: 0,
    erpCents: 50_000,
    totalCents: 50_000,
    partial: true,
  },
];

function monthlyBody(months = MONTHS) {
  return { months, dataAsOf: "2026-12-09T13:00:00.000Z" };
}

type Answer = (url: URL) => Response | Promise<Response>;

function renderPanel({
  role = "GERENTE" as UserRole,
  path = "/painel",
  week = (() => HttpResponse.json(weekBody())) as Answer,
  overdue = (() => HttpResponse.json(overdueBody())) as Answer,
  monthly = (() => HttpResponse.json(monthlyBody())) as Answer,
  syncStatus = FRESH_SYNC_STATUS as object,
} = {}) {
  const weekRequests: URL[] = [];
  const overdueRequests: URL[] = [];
  const monthlyRequests: URL[] = [];
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json(syncStatus),
    ),
    http.get(`${API_BASE_URL}/api/v1/indicators/week`, ({ request }) => {
      const url = new URL(request.url);
      weekRequests.push(url);
      return week(url);
    }),
    http.get(`${API_BASE_URL}/api/v1/indicators/overdue`, ({ request }) => {
      const url = new URL(request.url);
      overdueRequests.push(url);
      return overdue(url);
    }),
    http.get(`${API_BASE_URL}/api/v1/indicators/monthly`, ({ request }) => {
      const url = new URL(request.url);
      monthlyRequests.push(url);
      return monthly(url);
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
  return { router, weekRequests, overdueRequests, monthlyRequests };
}

function addressParam(
  router: ReturnType<typeof createMemoryRouter>,
  name: string,
) {
  return new URLSearchParams(router.state.location.search).get(name);
}

function rowsOf(table: HTMLElement) {
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("commercial panel: the week", () => {
  it("shows the current week, its comparison, and the late customers", async () => {
    renderPanel();

    expect(
      await screen.findByText("Semana de 07/12 a 09/12/2026"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Painel do comercial" }),
    ).toBeInTheDocument();
    expect(screen.getByText("(semana atual, até hoje)")).toBeInTheDocument();
    expect(screen.getByText("Faturamento da semana")).toBeInTheDocument();
    expect(screen.getByText("R$ 1.125,00")).toBeInTheDocument();
    expect(screen.getByText("Títulos emitidos na semana")).toBeInTheDocument();
    expect(
      screen.getByText("Semana anterior (30/11 a 02/12)"),
    ).toBeInTheDocument();
    expect(screen.getByText("R$ 1.000,00")).toBeInTheDocument();
    expect(screen.getByText("▲ 12,5% · R$ 125,00")).toBeInTheDocument();
    expect(
      screen.getByText("Clientes em atraso", { selector: "span" }),
    ).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
  });

  it("shows a fall with a down arrow", async () => {
    renderPanel({
      week: () =>
        HttpResponse.json(
          weekBody({ invoicedCents: 80_000, previousCents: 100_000 }),
        ),
    });

    expect(await screen.findByText("▼ 20,0% · R$ 200,00")).toBeInTheDocument();
  });

  it("gives no percent when the previous week had no invoicing", async () => {
    renderPanel({
      week: () => HttpResponse.json(weekBody({ previousCents: 0 })),
    });

    expect(
      await screen.findByText("Sem faturamento na semana anterior"),
    ).toBeInTheDocument();
  });

  it("opens the overdue list from the count of late customers", async () => {
    const user = userEvent.setup();
    const { router } = renderPanel();

    await user.click(await screen.findByRole("button", { name: "Ver lista" }));

    expect(
      await screen.findByText("2 clientes com títulos vencidos"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Clientes em atraso" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(addressParam(router, "aba")).toBe("atrasos");
  });

  it("serves finance too", async () => {
    renderPanel({ role: "FINANCEIRO" });

    expect(
      await screen.findByText("Semana de 07/12 a 09/12/2026"),
    ).toBeInTheDocument();
  });
});

describe("commercial panel: navigation between weeks", () => {
  it("goes back one week and keeps it in the address", async () => {
    const user = userEvent.setup();
    const { router, weekRequests } = renderPanel({
      week: (url) =>
        HttpResponse.json(
          url.searchParams.get("semana") === "2026-11-30"
            ? weekBody({
                from: "2026-11-30",
                to: "2026-12-06",
                previousFrom: "2026-11-23",
                previousTo: "2026-11-29",
              })
            : weekBody(),
        ),
    });

    expect(
      await screen.findByRole("button", { name: "Próxima semana" }),
    ).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Semana anterior" }));

    expect(
      await screen.findByText("Semana de 30/11 a 06/12/2026"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("(semana atual, até hoje)"),
    ).not.toBeInTheDocument();
    expect(addressParam(router, "semana")).toBe("2026-11-30");
    expect(weekRequests.at(-1)?.searchParams.get("semana")).toBe("2026-11-30");
    expect(
      screen.getByRole("button", { name: "Próxima semana" }),
    ).toBeEnabled();
  });

  it("returns to the current week without a week in the address", async () => {
    const user = userEvent.setup();
    const { router, weekRequests } = renderPanel({
      path: "/painel?semana=2026-11-30",
      week: (url) =>
        HttpResponse.json(
          url.searchParams.has("semana")
            ? weekBody({ from: "2026-11-30", to: "2026-12-06" })
            : weekBody(),
        ),
    });

    await screen.findByText("Semana de 30/11 a 06/12/2026");
    await user.click(screen.getByRole("button", { name: "Próxima semana" }));

    expect(
      await screen.findByText("Semana de 07/12 a 09/12/2026"),
    ).toBeInTheDocument();
    expect(addressParam(router, "semana")).toBeNull();
    expect(weekRequests.at(-1)?.searchParams.has("semana")).toBe(false);
  });

  it.each([
    ["a Wednesday", "2026-12-02"],
    ["a future Monday", "2026-12-14"],
  ])(
    "asks for the current week when the address has %s",
    async (_case, semana) => {
      const { weekRequests } = renderPanel({
        path: `/painel?semana=${semana}`,
      });

      expect(
        await screen.findByText("Semana de 07/12 a 09/12/2026"),
      ).toBeInTheDocument();
      expect(weekRequests.every((url) => !url.searchParams.has("semana"))).toBe(
        true,
      );
    },
  );
});

describe("commercial panel: invoicing per seller and per state", () => {
  it("lists sellers and states in the order of the API", async () => {
    renderPanel();

    const sellers = await screen.findByRole("table", { name: "Por vendedor" });
    expect(
      within(sellers)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Vendedor", "Semana", "Semana anterior"]);
    expect(rowsOf(sellers)).toEqual([
      ["Ana Lúcia", "R$ 1.500,00", "R$ 0,00"],
      ["Bruno", "R$ 0,00", "R$ 700,00"],
    ]);

    const states = screen.getByRole("table", { name: "Por estado" });
    expect(
      within(states)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Estado", "Semana", "Semana anterior"]);
    expect(rowsOf(states)).toEqual([
      ["PE", "R$ 950,00", "R$ 700,00"],
      ["PB", "R$ 500,00", "R$ 0,00"],
    ]);
  });

  it("names a row without a synchronized record", async () => {
    renderPanel({
      week: () =>
        HttpResponse.json(
          weekBody({
            bySeller: [
              { sellerName: null, currentCents: 10_000, previousCents: 0 },
            ],
            byState: [{ state: null, currentCents: 10_000, previousCents: 0 }],
          }),
        ),
    });

    const sellers = await screen.findByRole("table", { name: "Por vendedor" });
    expect(rowsOf(sellers)).toEqual([
      ["Sem cadastro sincronizado", "R$ 100,00", "R$ 0,00"],
    ]);
    expect(rowsOf(screen.getByRole("table", { name: "Por estado" }))).toEqual([
      ["Sem cadastro sincronizado", "R$ 100,00", "R$ 0,00"],
    ]);
  });

  it("says when neither week has invoicing", async () => {
    renderPanel({
      week: () =>
        HttpResponse.json(
          weekBody({
            invoicedCents: 0,
            previousCents: 0,
            bySeller: [],
            byState: [],
          }),
        ),
    });

    expect(
      await screen.findAllByText(
        "Nenhum faturamento nesta semana nem na anterior.",
      ),
    ).toHaveLength(2);
  });
});

describe("commercial panel: overdue customers", () => {
  it("lists each late customer with a link to the profile", async () => {
    const { overdueRequests } = renderPanel({
      role: "FINANCEIRO",
      path: "/painel?aba=atrasos",
    });

    expect(
      await screen.findByText("2 clientes com títulos vencidos"),
    ).toBeInTheDocument();
    expect(screen.getByText("Total vencido")).toBeInTheDocument();
    expect(screen.getByText("R$ 1.800,00")).toBeInTheDocument();

    const table = screen.getByRole("table", { name: "Clientes em atraso" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Cliente", "Vendedor", "Valor vencido", "Maior atraso"]);
    const [first, second] = within(table).getAllByRole("row").slice(1) as [
      HTMLElement,
      HTMLElement,
    ];
    expect(
      within(first).getByRole("link", { name: "Elétrica Fictícia Um" }),
    ).toHaveAttribute("href", "/clientes/C0001");
    expect(within(first).getByText("C0001")).toBeInTheDocument();
    expect(within(first).getByText("Bruno")).toBeInTheDocument();
    expect(within(first).getByText("R$ 1.600,00")).toBeInTheDocument();
    expect(within(first).getByText("30 dias")).toBeInTheDocument();
    expect(
      within(second).getByText("Cliente sem cadastro sincronizado"),
    ).toBeInTheDocument();
    expect(within(second).getByText("C0050")).toBeInTheDocument();
    expect(within(second).getByText("1 dia")).toBeInTheDocument();
    expect(within(second).queryByRole("link")).not.toBeInTheDocument();
    expect(overdueRequests.at(-1)?.searchParams.has("vendedor")).toBe(false);
  });

  it("counts one late customer in the singular", async () => {
    renderPanel({
      path: "/painel?aba=atrasos",
      overdue: () =>
        HttpResponse.json(overdueBody(OVERDUE_CUSTOMERS.slice(0, 1))),
    });

    expect(
      await screen.findByText("1 cliente com títulos vencidos"),
    ).toBeInTheDocument();
  });

  it("filters by portfolio through the address", async () => {
    const user = userEvent.setup();
    const { router, overdueRequests } = renderPanel({
      path: "/painel?aba=atrasos",
      overdue: (url) =>
        HttpResponse.json(
          overdueBody(
            url.searchParams.get("vendedor") === "Bruno"
              ? OVERDUE_CUSTOMERS.slice(0, 1)
              : OVERDUE_CUSTOMERS,
          ),
        ),
    });

    const select = await screen.findByLabelText("Carteira");
    expect(
      within(select)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Todas as carteiras", "Ana Lúcia", "Bruno"]);

    await user.selectOptions(select, "Bruno");
    expect(
      await screen.findByText("1 cliente com títulos vencidos"),
    ).toBeInTheDocument();
    expect(addressParam(router, "carteira")).toBe("Bruno");
    expect(overdueRequests.at(-1)?.searchParams.get("vendedor")).toBe("Bruno");

    await user.selectOptions(
      screen.getByLabelText("Carteira"),
      "Todas as carteiras",
    );
    expect(
      await screen.findByText("2 clientes com títulos vencidos"),
    ).toBeInTheDocument();
    expect(addressParam(router, "carteira")).toBeNull();
    // Every portfolio was asked first without `vendedor`; the cached answer comes back.
    expect(overdueRequests[0]?.searchParams.has("vendedor")).toBe(false);
  });

  it("says when nobody is late", async () => {
    renderPanel({
      path: "/painel?aba=atrasos",
      overdue: () => HttpResponse.json(overdueBody([])),
    });

    expect(
      await screen.findByText("Nenhum cliente com títulos vencidos."),
    ).toBeInTheDocument();
  });
});

describe("commercial panel: time, loading, and failure", () => {
  it("shows the time of the data in Recife", async () => {
    renderPanel();

    expect(
      await screen.findByText(
        "Atualizado com a sincronização de 09/12/2026 às 10:00",
      ),
    ).toBeInTheDocument();
  });

  it("says when the data was never synchronized", async () => {
    renderPanel({
      week: () => HttpResponse.json(weekBody({ dataAsOf: null })),
    });

    expect(
      await screen.findByText("Ainda sem sincronização com o ERP"),
    ).toBeInTheDocument();
  });

  it("offers to try again after a failure", async () => {
    const user = userEvent.setup();
    let fail = true;
    renderPanel({
      week: () =>
        fail
          ? HttpResponse.json({ title: "Error" }, { status: 500 })
          : HttpResponse.json(weekBody()),
    });

    expect(
      await screen.findByText("Não foi possível carregar o painel."),
    ).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(
      await screen.findByText("Semana de 07/12 a 09/12/2026"),
    ).toBeInTheDocument();
  });

  it("warns when the receivables are outdated", async () => {
    renderPanel({
      syncStatus: {
        ...FRESH_SYNC_STATUS,
        resources: FRESH_SYNC_STATUS.resources.map((resource) =>
          resource.resource === "receivables"
            ? {
                ...resource,
                lastSuccessAt: "2026-12-09T12:00:00.000Z",
                stale: true,
              }
            : resource,
        ),
        oldestSuccessAt: "2026-12-09T12:00:00.000Z",
      },
    });

    expect(
      await screen.findByText(/Os dados de títulos podem estar desatualizados/),
    ).toBeInTheDocument();
  });

  it("waits for the API before showing numbers", async () => {
    renderPanel({ week: () => new Promise<Response>(() => undefined) });

    expect(
      await screen.findByText("Carregando o painel..."),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByText("Faturamento da semana"),
      ).not.toBeInTheDocument(),
    );
  });
});

describe("commercial panel: monthly evolution", () => {
  it("opens the monthly tab with the chart, the legend, and the table, and keeps it in the address", async () => {
    const user = userEvent.setup();
    const { router } = renderPanel();

    await user.click(
      await screen.findByRole("tab", { name: "Evolução mensal" }),
    );

    const table = await screen.findByRole("table", {
      name: "Faturamento por mês",
    });
    expect(addressParam(router, "aba")).toBe("evolucao");
    expect(
      screen.getByText(
        "Faturamento por mês, de janeiro de 2025 até o mês atual.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Gráfico do faturamento por mês" }),
    ).toBeInTheDocument();
    const legend = screen.getByRole("list", { name: "Legenda do gráfico" });
    expect(
      within(legend)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Histórico das planilhas", "ERP"]);
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Cliente", "Vendedor", "Valor vencido", "Maior atraso"]);
    const [first, second] = within(table).getAllByRole("row").slice(1) as [
      HTMLElement,
      HTMLElement,
    ];
    expect(
      within(first).getByRole("link", { name: "Elétrica Fictícia Um" }),
    ).toHaveAttribute("href", "/clientes/C0001");
    expect(within(first).getByText("C0001")).toBeInTheDocument();
    expect(within(first).getByText("Bruno")).toBeInTheDocument();
    expect(within(first).getByText("R$ 1.600,00")).toBeInTheDocument();
    expect(within(first).getByText("30 dias")).toBeInTheDocument();
    expect(
      within(second).getByText("Cliente sem cadastro sincronizado"),
    ).toBeInTheDocument();
    expect(within(second).getByText("C0050")).toBeInTheDocument();
    expect(within(second).getByText("1 dia")).toBeInTheDocument();
    expect(within(second).queryByRole("link")).not.toBeInTheDocument();
    expect(overdueRequests.at(-1)?.searchParams.has("vendedor")).toBe(false);
  });

  it("counts one late customer in the singular", async () => {
    renderPanel({
      path: "/painel?aba=atrasos",
      overdue: () =>
        HttpResponse.json(overdueBody(OVERDUE_CUSTOMERS.slice(0, 1))),
    });

    expect(
      await screen.findByText("1 cliente com títulos vencidos"),
    ).toBeInTheDocument();
  });

  it("filters by portfolio through the address", async () => {
    const user = userEvent.setup();
    const { router, overdueRequests } = renderPanel({
      path: "/painel?aba=atrasos",
      overdue: (url) =>
        HttpResponse.json(
          overdueBody(
            url.searchParams.get("vendedor") === "Bruno"
              ? OVERDUE_CUSTOMERS.slice(0, 1)
              : OVERDUE_CUSTOMERS,
          ),
        ),
    });

    const select = await screen.findByLabelText("Carteira");
    expect(
      within(select)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Todas as carteiras", "Ana Lúcia", "Bruno"]);

    await user.selectOptions(select, "Bruno");
    expect(
      await screen.findByText("1 cliente com títulos vencidos"),
    ).toBeInTheDocument();
    expect(addressParam(router, "carteira")).toBe("Bruno");
    expect(overdueRequests.at(-1)?.searchParams.get("vendedor")).toBe("Bruno");

    await user.selectOptions(
      screen.getByLabelText("Carteira"),
      "Todas as carteiras",
    );
    expect(
      await screen.findByText("2 clientes com títulos vencidos"),
    ).toBeInTheDocument();
    expect(addressParam(router, "carteira")).toBeNull();
    // Every portfolio was asked first without `vendedor`; the cached answer comes back.
    expect(overdueRequests[0]?.searchParams.has("vendedor")).toBe(false);
  });

  it("says when nobody is late", async () => {
    renderPanel({
      path: "/painel?aba=atrasos",
      overdue: () => HttpResponse.json(overdueBody([])),
    });

    expect(
      await screen.findByText("Nenhum cliente com títulos vencidos."),
    ).toBeInTheDocument();
  });
});

describe("commercial panel: time, loading, and failure", () => {
  it("shows the time of the data in Recife", async () => {
    renderPanel();

    expect(
      await screen.findByText(
        "Atualizado com a sincronização de 09/12/2026 às 10:00",
      ),
    ).toBeInTheDocument();
  });

  it("says when the data was never synchronized", async () => {
    renderPanel({
      week: () => HttpResponse.json(weekBody({ dataAsOf: null })),
    });

    expect(
      await screen.findByText("Ainda sem sincronização com o ERP"),
    ).toBeInTheDocument();
  });

  it("offers to try again after a failure", async () => {
    const user = userEvent.setup();
    let fail = true;
    renderPanel({
      week: () =>
        fail
          ? HttpResponse.json({ title: "Error" }, { status: 500 })
          : HttpResponse.json(weekBody()),
    });

    expect(
      await screen.findByText("Não foi possível carregar o painel."),
    ).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(
      await screen.findByText("Semana de 07/12 a 09/12/2026"),
    ).toBeInTheDocument();
  });

  it("warns when the receivables are outdated", async () => {
    renderPanel({
      syncStatus: {
        ...FRESH_SYNC_STATUS,
        resources: FRESH_SYNC_STATUS.resources.map((resource) =>
          resource.resource === "receivables"
            ? {
                ...resource,
                lastSuccessAt: "2026-12-09T12:00:00.000Z",
                stale: true,
              }
            : resource,
        ),
        oldestSuccessAt: "2026-12-09T12:00:00.000Z",
      },
    });

    expect(
      await screen.findByText(/Os dados de títulos podem estar desatualizados/),
    ).toBeInTheDocument();
  });

  it("waits for the API before showing numbers", async () => {
    renderPanel({ week: () => new Promise<Response>(() => undefined) });

    expect(
      await screen.findByText("Carregando o painel..."),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByText("Faturamento da semana"),
      ).not.toBeInTheDocument(),
    );
  });
});

describe("commercial panel: monthly evolution", () => {
  it("opens the monthly tab with the chart, the legend, and the table, and keeps it in the address", async () => {
    const user = userEvent.setup();
    const { router } = renderPanel();

    await user.click(
      await screen.findByRole("tab", { name: "Evolução mensal" }),
    );

    const table = await screen.findByRole("table", {
      name: "Faturamento por mês",
    });
    expect(addressParam(router, "aba")).toBe("evolucao");
    expect(
      screen.getByText(
        "Faturamento por mês, de janeiro de 2025 até o mês atual.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Gráfico do faturamento por mês" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Histórico das planilhas", { selector: "li *, li" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("ERP", { selector: "li *, li" }),
    ).toBeInTheDocument();
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Mês", "Histórico das planilhas", "ERP", "Total"]);
    expect(rowsOf(table)).toEqual([
      ["mar/2025", "R$ 1.000,00", "R$ 0,00", "R$ 1.000,00"],
      ["out/2026", "R$ 300,00", "R$ 520,00", "R$ 820,00"],
      ["nov/2026", "R$ 0,00", "R$ 2.600,00", "R$ 2.600,00"],
      ["dez/2026 (parcial)", "R$ 0,00", "R$ 500,00", "R$ 500,00"],
    ]);
    expect(
      screen.getByText(
        "Um título que está no histórico e no ERP conta uma vez, pelo ERP.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Atualizado com a sincronização de 09/12/2026 às 10:00"),
    ).toBeInTheDocument();
  });

  it("labels the current month's bar as partial", async () => {
    renderPanel({ path: "/painel?aba=evolucao" });

    const chart = await screen.findByRole("img", {
      name: "Gráfico do faturamento por mês",
    });
    expect(within(chart).getByText("parcial")).toBeInTheDocument();
    expect(within(chart).getAllByText("parcial")).toHaveLength(1);
  });

  it("opens from the address and asks only for the monthly invoicing", async () => {
    const { weekRequests, overdueRequests, monthlyRequests } = renderPanel({
      role: "FINANCEIRO",
      path: "/painel?aba=evolucao",
    });

    expect(
      await screen.findByRole("table", { name: "Faturamento por mês" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Evolução mensal" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(monthlyRequests).toHaveLength(1);
    expect(weekRequests).toHaveLength(0);
    expect(overdueRequests).toHaveLength(0);
  });

  it("offers to try again after a failure", async () => {
    const user = userEvent.setup();
    let fail = true;
    renderPanel({
      path: "/painel?aba=evolucao",
      monthly: () =>
        fail
          ? HttpResponse.json({ title: "Error" }, { status: 500 })
          : HttpResponse.json(monthlyBody()),
    });

    expect(
      await screen.findByText("Não foi possível carregar o painel."),
    ).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(
      await screen.findByRole("table", { name: "Faturamento por mês" }),
    ).toBeInTheDocument();
  });

  it("waits for the API before showing the months", async () => {
    renderPanel({
      path: "/painel?aba=evolucao",
      monthly: () => new Promise<Response>(() => undefined),
    });

    expect(
      await screen.findByText("Carregando o painel..."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Evolução mensal" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(
      screen.queryByRole("table", { name: "Faturamento por mês" }),
    ).not.toBeInTheDocument();
  });
});
