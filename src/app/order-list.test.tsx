import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { UserRole } from "@/features/auth/types/auth";
import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";
import {
  API_BASE_URL,
  freshSyncStatusHandler,
  TEST_USERS,
} from "./testing/portal-fixtures";

type ListedOrder = {
  id: number;
  status: string;
  customer: { code: string; legalName: string };
  sellerName: string;
  createdAt: string;
  statusChangedAt: string;
  erpNumber: number | null;
  itemCount: number;
  totalCents: number;
};

function listedOrder(overrides: Partial<ListedOrder> = {}): ListedOrder {
  return {
    id: 1032,
    status: "ENVIADO",
    customer: { code: "C0003", legalName: "Elétrica Juazeiro Ltda" },
    sellerName: "Patrícia Lins",
    createdAt: "2026-12-07T13:00:00.000Z",
    statusChangedAt: "2026-12-07T13:05:00.000Z",
    erpNumber: 70_001,
    itemCount: 2,
    totalCents: 4_995_800,
    ...overrides,
  };
}

const TWO_ORDERS = [
  listedOrder(),
  listedOrder({
    id: 1031,
    status: "RASCUNHO",
    customer: { code: "C0004", legalName: "Casa das Lâmpadas Ltda" },
    sellerName: "Juliana Freitas",
    createdAt: "2026-12-06T13:00:00.000Z",
    statusChangedAt: "2026-12-06T13:00:00.000Z",
    erpNumber: null,
    totalCents: 129_000,
  }),
];

function listBody(
  orders: ListedOrder[] = TWO_ORDERS,
  { total = orders.length, page = 1 } = {},
) {
  return { orders, total, page, pageSize: 20 };
}

type ListAnswer = (url: URL) => Response | Promise<Response>;

function renderList(
  role: UserRole,
  path = "/pedidos",
  answer: ListAnswer = () => HttpResponse.json(listBody()),
) {
  const requests: URL[] = [];
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    freshSyncStatusHandler(),
    http.get(`${API_BASE_URL}/api/v1/orders`, ({ request }) => {
      const url = new URL(request.url);
      requests.push(url);
      return answer(url);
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

async function findOrders() {
  return screen.findByRole("table", { name: /pedidos/i });
}

function addressParam(
  router: ReturnType<typeof createMemoryRouter>,
  name: string,
) {
  return new URLSearchParams(router.state.location.search).get(name);
}

describe("order list", () => {
  it("shows the seller their orders, newest first, without the Vendedor column", async () => {
    renderList("VENDEDOR");

    const table = await findOrders();

    expect(
      screen.getByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Os pedidos que você criou, do mais recente para o mais antigo.",
      ),
    ).toBeInTheDocument();
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Pedido", "Cliente", "Data", "Status", "Nº ERP", "Total"]);

    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    const [sent, draft] = rows as [HTMLElement, HTMLElement];
    expect(within(sent).getByText("#1032")).toBeInTheDocument();
    expect(
      within(sent).getByText("Elétrica Juazeiro Ltda"),
    ).toBeInTheDocument();
    expect(within(sent).getByText("07/12/2026")).toBeInTheDocument();
    expect(within(sent).getByText("Enviado ao ERP")).toBeInTheDocument();
    expect(within(sent).getByText("70001")).toBeInTheDocument();
    expect(within(sent).getByText("R$ 49.958,00")).toBeInTheDocument();
    expect(within(draft).getByText("#1031")).toBeInTheDocument();
    expect(within(draft).getByText("Rascunho")).toBeInTheDocument();
    expect(within(draft).getByText("—")).toBeInTheDocument();
    expect(within(draft).getByText("R$ 1.290,00")).toBeInTheDocument();
  });

  it.each(["GERENTE", "FINANCEIRO"] as const)(
    "shows %s every seller with the Vendedor column",
    async (role) => {
      renderList(role);

      const table = await findOrders();

      expect(
        screen.getByRole("heading", { level: 1, name: "Pedidos" }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Pedidos de todos os vendedores, do mais recente para o mais antigo.",
        ),
      ).toBeInTheDocument();
      expect(
        within(table).getByRole("columnheader", { name: "Vendedor" }),
      ).toBeInTheDocument();
      expect(within(table).getByText("Patrícia Lins")).toBeInTheDocument();
      expect(within(table).getByText("Juliana Freitas")).toBeInTheDocument();
    },
  );

  it.each([
    ["BLOQUEADO_CREDITO", "Bloqueado por crédito"],
    ["ENVIANDO", "Enviando"],
    ["ERRO_ENVIO", "Erro de envio"],
    ["AGUARDANDO_FINANCEIRO", "Aguardando financeiro"],
    ["RECUSADO", "Recusado"],
  ])("labels the status %s", async (status, label) => {
    renderList("VENDEDOR", "/pedidos", () =>
      HttpResponse.json(listBody([listedOrder({ status })])),
    );

    const table = await findOrders();

    expect(within(table).getByText(label)).toBeInTheDocument();
  });

  it("opens the order from its row", async () => {
    const user = userEvent.setup();
    const { router } = renderList("VENDEDOR");
    const table = await findOrders();

    await user.click(within(table).getByRole("link", { name: "#1032" }));

    expect(router.state.location.pathname).toBe("/pedidos/1032");
  });

  it("opens the order from its row with the keyboard and returns to the list", async () => {
    const user = userEvent.setup();
    const { router } = renderList("GERENTE", "/pedidos?status=ENVIADO");
    const table = await findOrders();

    within(table)
      .getByRole("row", { name: /Pedido #1032/ })
      .focus();
    await user.keyboard("{Enter}");

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/pedidos/1032"),
    );
    expect(router.state.location.state).toEqual({
      from: "/pedidos?status=ENVIADO",
    });
  });

  it("moves to the next page and keeps it in the address", async () => {
    const user = userEvent.setup();
    const { router, requests } = renderList("VENDEDOR", "/pedidos", (url) =>
      HttpResponse.json(
        listBody(TWO_ORDERS, {
          total: 45,
          page: Number(url.searchParams.get("page")),
        }),
      ),
    );
    await findOrders();
    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Próxima" }));

    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get("page")).toBe("2"),
    );
    expect(addressParam(router, "pagina")).toBe("2");
    expect(await screen.findByText("Página 2 de 3")).toBeInTheDocument();
  });

  it("says when no order matches", async () => {
    renderList("VENDEDOR", "/pedidos", () => HttpResponse.json(listBody([])));

    expect(
      await screen.findByText("Nenhum pedido com esses filtros."),
    ).toBeInTheDocument();
  });

  it("explains a failure and tries again", async () => {
    const user = userEvent.setup();
    let calls = 0;
    renderList("VENDEDOR", "/pedidos", () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(
            { title: "Internal Server Error", status: 500 },
            { status: 500 },
          )
        : HttpResponse.json(listBody());
    });

    expect(
      await screen.findByText("Não foi possível carregar os pedidos."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await findOrders()).toBeInTheDocument();
  });
});

describe("order list filters", () => {
  it("lets a manager filter the refused orders", async () => {
    const user = userEvent.setup();
    const { requests } = renderList("GERENTE", "/pedidos", (url) =>
      HttpResponse.json(
        listBody(
          url.searchParams.get("status") === "RECUSADO"
            ? [listedOrder({ status: "RECUSADO" })]
            : [listedOrder()],
        ),
      ),
    );
    await findOrders();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status" }),
      "Recusado",
    );

    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get("status")).toBe("RECUSADO"),
    );
    const table = await findOrders();
    expect(await within(table).findByText("Recusado")).toBeInTheDocument();
  });

  it("filters by customer and status and keeps both in the address", async () => {
    const user = userEvent.setup();
    const { router, requests } = renderList("VENDEDOR");
    await findOrders();

    await user.type(
      screen.getByRole("searchbox", { name: "Filtrar por cliente" }),
      "juazeiro",
    );
    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get("q")).toBe("juazeiro"),
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status" }),
      "Erro de envio",
    );

    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get("status")).toBe("ERRO_ENVIO"),
    );
    expect(requests.at(-1)?.searchParams.get("q")).toBe("juazeiro");
    expect(addressParam(router, "busca")).toBe("juazeiro");
    expect(addressParam(router, "status")).toBe("ERRO_ENVIO");
  });

  it("offers every status", async () => {
    renderList("VENDEDOR");
    await findOrders();

    const options = within(
      screen.getByRole("combobox", { name: "Status" }),
    ).getAllByRole("option");

    expect(options.map((option) => option.textContent)).toEqual([
      "Todos os status",
      "Rascunho",
      "Bloqueado por crédito",
      "Enviando",
      "Enviado ao ERP",
      "Erro de envio",
      "Aguardando financeiro",
      "Recusado",
    ]);
  });

  it("returns to the first page when a filter changes", async () => {
    const user = userEvent.setup();
    const { router, requests } = renderList(
      "VENDEDOR",
      "/pedidos?pagina=3",
      (url) =>
        HttpResponse.json(
          listBody(TWO_ORDERS, {
            total: 45,
            page: Number(url.searchParams.get("page")),
          }),
        ),
    );
    await findOrders();
    expect(requests[0]?.searchParams.get("page")).toBe("3");

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status" }),
      "Rascunho",
    );

    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get("page")).toBe("1"),
    );
    expect(addressParam(router, "pagina")).toBeNull();
  });

  it("restores the filters from the address", async () => {
    const { requests } = renderList(
      "GERENTE",
      "/pedidos?busca=juazeiro&status=ENVIADO&vendedor=Patr%C3%ADcia%20Lins&pagina=2",
    );
    await findOrders();

    expect(
      screen.getByRole("searchbox", { name: "Filtrar por cliente" }),
    ).toHaveValue("juazeiro");
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveValue(
      "ENVIADO",
    );
    expect(screen.getByRole("combobox", { name: "Vendedor" })).toHaveValue(
      "Patrícia Lins",
    );
    expect(requests[0]?.searchParams.get("q")).toBe("juazeiro");
    expect(requests[0]?.searchParams.get("status")).toBe("ENVIADO");
    expect(requests[0]?.searchParams.get("vendedor")).toBe("Patrícia Lins");
    expect(requests[0]?.searchParams.get("page")).toBe("2");
  });

  it("ignores a status from the address that does not exist", async () => {
    const { requests } = renderList("VENDEDOR", "/pedidos?status=FATURADO");
    await findOrders();

    expect(requests[0]?.searchParams.get("status")).toBeNull();
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveValue("");
  });

  it("lets a manager filter by the sellers of the orders shown", async () => {
    const user = userEvent.setup();
    const { router, requests } = renderList("GERENTE");
    await findOrders();
    const sellerFilter = screen.getByRole("combobox", { name: "Vendedor" });

    expect(
      within(sellerFilter)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Todos os vendedores", "Juliana Freitas", "Patrícia Lins"]);

    await user.selectOptions(sellerFilter, "Patrícia Lins");

    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get("vendedor")).toBe(
        "Patrícia Lins",
      ),
    );
    expect(addressParam(router, "vendedor")).toBe("Patrícia Lins");
  });

  it("keeps the chosen seller among the options when the page has no order of theirs", async () => {
    renderList("FINANCEIRO", "/pedidos?vendedor=Carla%20Menezes", () =>
      HttpResponse.json(listBody([])),
    );
    await screen.findByText("Nenhum pedido com esses filtros.");

    const sellerFilter = screen.getByRole("combobox", { name: "Vendedor" });

    expect(sellerFilter).toHaveValue("Carla Menezes");
    expect(
      within(sellerFilter)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Todos os vendedores", "Carla Menezes"]);
  });

  it("gives a seller no seller filter", async () => {
    renderList("VENDEDOR");
    await findOrders();

    expect(
      screen.queryByRole("combobox", { name: "Vendedor" }),
    ).not.toBeInTheDocument();
  });
});
