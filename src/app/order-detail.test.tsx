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

const SENT_MESSAGE = "Pedido enviado ao ERP com o número 70001.";

function orderBody(overrides: Record<string, unknown> = {}) {
  return {
    id: 1032,
    status: "ENVIADO",
    customer: { code: "C0003", legalName: "Elétrica Juazeiro Ltda" },
    items: [
      {
        productCode: "P00002",
        description: "Cabo flexível 2,5mm² 750V",
        unit: "RL",
        unitPriceCents: 29_900,
        quantity: 100,
        subtotalCents: 2_990_000,
        metersPerRoll: 100,
        active: true,
      },
      {
        productCode: "P00047",
        description: "Tomada 2P+T 10A branca",
        unit: "UN",
        unitPriceCents: 1_290,
        quantity: 1_550,
        subtotalCents: 1_999_500,
        metersPerRoll: null,
        active: true,
      },
    ],
    itemCount: 2,
    maxItems: 50,
    totalCents: 4_989_500,
    credit: {
      availableCents: 10_000_000,
      availableAfterCents: 5_010_500,
      exceedsByCents: 0,
      canOrder: true,
      orderBlock: null,
    },
    savedAt: "2026-12-07T13:05:00.000Z",
    conversion: null,
    erpNumber: 70_001,
    message: SENT_MESSAGE,
    creditCheck: null,
    ...overrides,
  };
}

const SENT_HISTORY = [
  {
    fromStatus: null,
    toStatus: "RASCUNHO",
    at: "2026-12-07T13:00:00.000Z",
    by: "Patrícia Lins",
    message: null,
  },
  {
    fromStatus: "RASCUNHO",
    toStatus: "ENVIANDO",
    at: "2026-12-07T13:04:00.000Z",
    by: "Patrícia Lins",
    message: null,
  },
  {
    fromStatus: "ENVIANDO",
    toStatus: "ENVIADO",
    at: "2026-12-07T13:05:00.000Z",
    by: "Patrícia Lins",
    message: SENT_MESSAGE,
  },
];

function problem(status: number, detail: string) {
  return HttpResponse.json(
    { type: "about:blank", title: "Problem", status, detail },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}

type Answer = () => Response | Promise<Response>;

function renderDetail(
  role: UserRole,
  path = "/pedidos/1032",
  {
    order = () => HttpResponse.json(orderBody()),
    history = () => HttpResponse.json({ history: SENT_HISTORY }),
    submit = () => HttpResponse.json(orderBody()),
  }: { order?: Answer; history?: Answer; submit?: Answer } = {},
) {
  const orderRequests: string[] = [];
  const submitBodies: unknown[] = [];
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    freshSyncStatusHandler(),
    http.get(`${API_BASE_URL}/api/v1/orders`, () =>
      HttpResponse.json({
        orders: [
          {
            id: 1032,
            status: "ENVIADO",
            customer: { code: "C0003", legalName: "Elétrica Juazeiro Ltda" },
            sellerName: "Patrícia Lins",
            createdAt: "2026-12-07T13:00:00.000Z",
            statusChangedAt: "2026-12-07T13:05:00.000Z",
            erpNumber: 70_001,
            itemCount: 2,
            totalCents: 4_989_500,
          },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
      }),
    ),
    http.get(`${API_BASE_URL}/api/v1/orders/:id`, ({ request }) => {
      orderRequests.push(new URL(request.url).pathname);
      return order();
    }),
    http.get(`${API_BASE_URL}/api/v1/orders/:id/history`, () => history()),
    http.post(
      `${API_BASE_URL}/api/v1/orders/:id/submit`,
      async ({ request }) => {
        submitBodies.push(await request.json());
        return submit();
      },
    ),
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
  return { router, orderRequests, submitBodies };
}

async function findHeading(name: string) {
  return screen.findByRole("heading", { level: 1, name });
}

describe("order detail", () => {
  it("shows a sent order with its ERP number, message, items, and total", async () => {
    renderDetail("VENDEDOR");

    await findHeading("Pedido #1032");

    expect(screen.getAllByText("Enviado ao ERP").length).toBeGreaterThan(0);
    expect(screen.getByText("Elétrica Juazeiro Ltda")).toBeInTheDocument();
    expect(screen.getByText("Nº no ERP")).toBeInTheDocument();
    expect(screen.getByText("70001")).toBeInTheDocument();
    expect(screen.getAllByText(SENT_MESSAGE).length).toBeGreaterThan(0);
    const items = screen.getByRole("table", { name: "Itens do pedido" });
    expect(
      within(items).getByText("Cabo flexível 2,5mm² 750V"),
    ).toBeInTheDocument();
    expect(
      within(items).getByText("Tomada 2P+T 10A branca"),
    ).toBeInTheDocument();
    expect(screen.getByText("R$ 49.895,00")).toBeInTheDocument();
  });

  it("shows no ERP number before the order is sent", async () => {
    renderDetail("VENDEDOR", "/pedidos/1031", {
      order: () =>
        HttpResponse.json(
          orderBody({
            id: 1031,
            status: "RASCUNHO",
            erpNumber: null,
            message: null,
          }),
        ),
      history: () => HttpResponse.json({ history: SENT_HISTORY.slice(0, 1) }),
    });

    await findHeading("Pedido #1031");

    expect(screen.getAllByText("Rascunho").length).toBeGreaterThan(0);
    expect(screen.queryByText("Nº no ERP")).not.toBeInTheDocument();
  });

  it("lets finance read an order", async () => {
    renderDetail("FINANCEIRO");

    expect(await findHeading("Pedido #1032")).toBeInTheDocument();
  });

  it("explains an order of another portfolio", async () => {
    renderDetail("VENDEDOR", "/pedidos/1032", {
      order: () => problem(403, "Forbidden"),
      history: () => problem(403, "Forbidden"),
    });

    expect(
      await screen.findByText("Este pedido é de outra carteira."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Tentar novamente" }),
    ).not.toBeInTheDocument();
  });

  it("explains an unknown order", async () => {
    renderDetail("VENDEDOR", "/pedidos/9999", {
      order: () => problem(404, "Not Found"),
      history: () => problem(404, "Not Found"),
    });

    expect(
      await screen.findByText("Pedido não encontrado."),
    ).toBeInTheDocument();
  });

  it("does not ask the API for an id that is not a whole number", async () => {
    const { orderRequests } = renderDetail("VENDEDOR", "/pedidos/abc");

    expect(
      await screen.findByText("Pedido não encontrado."),
    ).toBeInTheDocument();
    expect(orderRequests).toEqual([]);
  });

  it("explains a failure and tries again", async () => {
    const user = userEvent.setup();
    let calls = 0;
    renderDetail("VENDEDOR", "/pedidos/1032", {
      order: () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ status: 500 }, { status: 500 })
          : HttpResponse.json(orderBody());
      },
    });

    expect(
      await screen.findByText("Não foi possível abrir o pedido."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await findHeading("Pedido #1032")).toBeInTheDocument();
  });
});

describe("order status history", () => {
  it("lists the changes newest first, with who, when, and the message", async () => {
    renderDetail("VENDEDOR");

    const history = await screen.findByRole("list", {
      name: "Histórico de status",
    });
    const entries = within(history).getAllByRole("listitem");

    expect(entries).toHaveLength(3);
    const [sent, sending, created] = entries as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ];
    expect(within(sent).getByText("Enviado ao ERP")).toBeInTheDocument();
    expect(within(sent).getByText("(antes: Enviando)")).toBeInTheDocument();
    expect(
      within(sent).getByText("07/12/2026 às 10:05 · Patrícia Lins"),
    ).toBeInTheDocument();
    expect(within(sent).getByText(SENT_MESSAGE)).toBeInTheDocument();
    expect(within(sending).getByText("(antes: Rascunho)")).toBeInTheDocument();
    expect(within(created).getByText("Rascunho")).toBeInTheDocument();
    expect(within(created).queryByText(/antes:/)).not.toBeInTheDocument();
    expect(
      within(created).getByText("07/12/2026 às 10:00 · Patrícia Lins"),
    ).toBeInTheDocument();
  });

  it("keeps the order on screen when the history fails", async () => {
    renderDetail("VENDEDOR", "/pedidos/1032", {
      history: () => HttpResponse.json({ status: 500 }, { status: 500 }),
    });

    expect(
      await screen.findByText("Não foi possível carregar o histórico."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Pedido #1032" }),
    ).toBeInTheDocument();
  });
});

describe("back to the order list", () => {
  it("returns to the list with its filters", async () => {
    const user = userEvent.setup();
    const { router } = renderDetail(
      "GERENTE",
      "/pedidos?status=ENVIADO&pagina=2",
    );
    const table = await screen.findByRole("table", { name: /pedidos/i });

    await user.click(within(table).getByRole("link", { name: "#1032" }));
    await findHeading("Pedido #1032");
    await user.click(screen.getByRole("link", { name: /voltar/i }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/pedidos"),
    );
    expect(router.state.location.search).toBe("?status=ENVIADO&pagina=2");
  });

  it("goes to the list when the order was opened directly", async () => {
    renderDetail("VENDEDOR");
    await findHeading("Pedido #1032");

    expect(screen.getByRole("link", { name: /voltar/i })).toHaveAttribute(
      "href",
      "/pedidos",
    );
  });
});

const ERROR_MESSAGE =
  "O ERP não confirmou o pedido. Tente de novo: reenviar não cria pedido em dobro.";

function draftOrder() {
  return orderBody({
    id: 1031,
    status: "RASCUNHO",
    customer: { code: "C0004", legalName: "Casa das Lâmpadas Ltda" },
    erpNumber: null,
    message: null,
  });
}

function failedOrder() {
  return orderBody({
    id: 1033,
    status: "ERRO_ENVIO",
    totalCents: 129_000,
    erpNumber: null,
    message: ERROR_MESSAGE,
  });
}

const FAILED_HISTORY = [
  ...SENT_HISTORY.slice(0, 2),
  {
    fromStatus: "ENVIANDO",
    toStatus: "ERRO_ENVIO",
    at: "2026-12-07T13:05:00.000Z",
    by: "Patrícia Lins",
    message: ERROR_MESSAGE,
  },
];

describe("order detail actions", () => {
  it.each(["VENDEDOR", "GERENTE"] as const)(
    "lets %s continue building a draft",
    async (role) => {
      const user = userEvent.setup();
      const { router } = renderDetail(role, "/pedidos/1031", {
        order: () => HttpResponse.json(draftOrder()),
        history: () => HttpResponse.json({ history: SENT_HISTORY.slice(0, 1) }),
      });
      await findHeading("Pedido #1031");

      expect(
        screen.getByText("Rascunho salvo. Continue de onde parou."),
      ).toBeInTheDocument();
      await user.click(
        screen.getByRole("link", { name: "Continuar montando" }),
      );

      expect(router.state.location.pathname).toBe("/pedidos/novo");
      expect(router.state.location.search).toBe("?cliente=C0004");
    },
  );

  it("tries again with the total shown and shows the order and history read again", async () => {
    const user = userEvent.setup();
    let sent = false;
    const { submitBodies } = renderDetail("GERENTE", "/pedidos/1033", {
      order: () =>
        HttpResponse.json(
          sent ? orderBody({ id: 1033, totalCents: 129_000 }) : failedOrder(),
        ),
      history: () =>
        HttpResponse.json({ history: sent ? SENT_HISTORY : FAILED_HISTORY }),
      submit: () => {
        sent = true;
        return HttpResponse.json(orderBody({ id: 1033, totalCents: 129_000 }));
      },
    });
    await findHeading("Pedido #1033");
    expect(screen.getAllByText(ERROR_MESSAGE).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => expect(screen.getByText("70001")).toBeInTheDocument());
    expect(submitBodies).toEqual([{ confirmedTotalCents: 129_000 }]);
    const history = screen.getByRole("list", { name: "Histórico de status" });
    await waitFor(() =>
      expect(
        within(history).getByText("(antes: Enviando)").previousSibling
          ?.textContent,
      ).toBe("Enviado ao ERP"),
    );
    expect(
      screen.queryByRole("button", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
  });

  it("shows the refusal of a new try in Portuguese", async () => {
    const user = userEvent.setup();
    renderDetail("VENDEDOR", "/pedidos/1033", {
      order: () => HttpResponse.json(failedOrder()),
      history: () => HttpResponse.json({ history: FAILED_HISTORY }),
      submit: () => problem(422, "O pedido só pode ser enviado com itens."),
    });
    await findHeading("Pedido #1033");

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByText("O pedido só pode ser enviado com itens."),
    ).toBeInTheDocument();
  });

  it.each([
    [
      "a conflict",
      () => problem(409, "O pedido mudou enquanto era conferido."),
    ],
    ["a failure", () => HttpResponse.error()],
  ])("reads the order again after %s", async (_case, answer) => {
    const user = userEvent.setup();
    let reads = 0;
    renderDetail("VENDEDOR", "/pedidos/1033", {
      order: () => {
        reads += 1;
        return HttpResponse.json(
          reads === 1 ? failedOrder() : orderBody({ id: 1033 }),
        );
      },
      history: () => HttpResponse.json({ history: FAILED_HISTORY }),
      submit: answer,
    });
    await findHeading("Pedido #1033");

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => expect(reads).toBe(2));
    expect(await screen.findByText("70001")).toBeInTheDocument();
  });

  it("gives finance no action on a draft or after a sending error", async () => {
    renderDetail("FINANCEIRO", "/pedidos/1031", {
      order: () => HttpResponse.json(draftOrder()),
      history: () => HttpResponse.json({ history: SENT_HISTORY.slice(0, 1) }),
    });
    await findHeading("Pedido #1031");

    expect(
      screen.queryByRole("link", { name: "Continuar montando" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Rascunho salvo. Continue de onde parou."),
    ).not.toBeInTheDocument();
  });

  it("gives finance no new try after a sending error", async () => {
    renderDetail("FINANCEIRO", "/pedidos/1033", {
      order: () => HttpResponse.json(failedOrder()),
      history: () => HttpResponse.json({ history: FAILED_HISTORY }),
    });
    await findHeading("Pedido #1033");

    expect(
      screen.queryByRole("button", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
  });

  it("offers no action on a sent order", async () => {
    renderDetail("VENDEDOR");
    await findHeading("Pedido #1032");

    expect(
      screen.queryByRole("button", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Continuar montando" }),
    ).not.toBeInTheDocument();
  });
});
