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

/** Sprint plan, screen 5: R$ 51.351,20 against R$ 50.299,52 available. */
const BLOCK_FIGURES = {
  limitCents: 5_300_000,
  openCents: 270_048,
  overdueCents: 0,
  availableCents: 5_029_952,
  totalCents: 5_135_120,
  exceedsByCents: 105_168,
};
const BLOCKED_ORDER = {
  id: 1034,
  status: "BLOQUEADO_CREDITO",
  totalCents: 5_135_120,
  erpNumber: null,
  message: "Pedido bloqueado por crédito: o total passa do disponível.",
  creditCheck: BLOCK_FIGURES,
};
const JUSTIFICATION = "Cliente antigo, paga em dia";
const WAITING_ORDER = {
  ...BLOCKED_ORDER,
  status: "AGUARDANDO_FINANCEIRO",
  message: "Pedido encaminhado ao financeiro.",
  justification: JUSTIFICATION,
};

const REASON = "Títulos vencidos há mais de 60 dias";
const APPROVED_ORDER = {
  ...BLOCKED_ORDER,
  status: "ENVIADO",
  erpNumber: 70_002,
  message: "Pedido enviado ao ERP com o número 70002.",
  creditCheck: null,
};
const REFUSED_ORDER = {
  ...WAITING_ORDER,
  status: "RECUSADO",
  message: "Pedido recusado. O vendedor vê o motivo no pedido.",
  refusalReason: REASON,
};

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
    forward = () => HttpResponse.json(orderBody(WAITING_ORDER)),
    approve = () => HttpResponse.json(orderBody(APPROVED_ORDER)),
    refuse = () => HttpResponse.json(orderBody(REFUSED_ORDER)),
  }: {
    order?: Answer;
    history?: Answer;
    submit?: Answer;
    forward?: Answer;
    approve?: Answer;
    refuse?: Answer;
  } = {},
) {
  const orderRequests: string[] = [];
  const submitBodies: unknown[] = [];
  const forwardBodies: unknown[] = [];
  const approveBodies: unknown[] = [];
  const refuseBodies: unknown[] = [];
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
    http.post(
      `${API_BASE_URL}/api/v1/orders/:id/forward`,
      async ({ request }) => {
        forwardBodies.push(await request.json());
        return forward();
      },
    ),
    http.post(
      `${API_BASE_URL}/api/v1/orders/:id/approve`,
      async ({ request }) => {
        approveBodies.push(await request.json());
        return approve();
      },
    ),
    http.post(
      `${API_BASE_URL}/api/v1/orders/:id/refuse`,
      async ({ request }) => {
        refuseBodies.push(await request.json());
        return refuse();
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
  return {
    router,
    orderRequests,
    submitBodies,
    forwardBodies,
    approveBodies,
    refuseBodies,
  };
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

describe("forwarding a blocked order from the detail", () => {
  const FIELD = "Justificativa para o financeiro";

  function blocked(role: UserRole, forward?: Answer) {
    return renderDetail(role, "/pedidos/1034", {
      order: () => HttpResponse.json(orderBody(BLOCKED_ORDER)),
      ...(forward ? { forward } : {}),
    });
  }

  it("shows the block figures and forwards with the justification", async () => {
    const user = userEvent.setup();
    const { forwardBodies } = blocked("VENDEDOR");
    await findHeading("Pedido #1034");

    const card = screen.getByRole("region", {
      name: "Pedido barrado por crédito e ainda não encaminhado",
    });
    expect(
      within(card).getByText(
        "Total R$ 51.351,20 · disponível R$ 50.299,52 · passou R$ 1.051,68. Para seguir, encaminhe ao financeiro com uma justificativa.",
      ),
    ).toBeVisible();
    await user.type(
      within(card).getByRole("textbox", { name: FIELD }),
      ` ${JUSTIFICATION} `,
    );
    await user.click(
      within(card).getByRole("button", { name: "Encaminhar ao financeiro" }),
    );

    expect(
      await screen.findByText("Aguardando a decisão do financeiro."),
    ).toBeVisible();
    expect(screen.getAllByText("Aguardando financeiro").length).toBeGreaterThan(
      0,
    );
    expect(forwardBodies).toEqual([{ justification: JUSTIFICATION }]);
    expect(
      screen.queryByRole("button", { name: "Encaminhar ao financeiro" }),
    ).not.toBeInTheDocument();
  });

  it("asks for a justification and sends nothing without one", async () => {
    const user = userEvent.setup();
    const { forwardBodies } = blocked("GERENTE");
    await findHeading("Pedido #1034");

    await user.click(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    );

    expect(
      await screen.findByText("Escreva a justificativa para encaminhar."),
    ).toBeVisible();
    expect(forwardBodies).toEqual([]);
  });

  it("shows the API's refusal", async () => {
    const user = userEvent.setup();
    blocked("VENDEDOR", () =>
      problem(
        409,
        "Só um pedido bloqueado por crédito pode ser encaminhado ao financeiro.",
      ),
    );
    await findHeading("Pedido #1034");

    await user.type(
      screen.getByRole("textbox", { name: FIELD }),
      JUSTIFICATION,
    );
    await user.click(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    );

    expect(
      await screen.findByText(
        "Só um pedido bloqueado por crédito pode ser encaminhado ao financeiro.",
      ),
    ).toBeVisible();
  });

  it("gives finance no forward", async () => {
    blocked("FINANCEIRO");
    await findHeading("Pedido #1034");

    expect(
      screen.queryByRole("button", { name: "Encaminhar ao financeiro" }),
    ).not.toBeInTheDocument();
  });
});

describe("finance decides on a waiting order", () => {
  function waiting(
    role: UserRole,
    answers: { approve?: Answer; refuse?: Answer } = {},
  ) {
    return renderDetail(role, "/pedidos/1034", {
      order: () =>
        HttpResponse.json(
          orderBody({
            ...WAITING_ORDER,
            message: `Justificativa: ${JUSTIFICATION}`,
          }),
        ),
      ...answers,
    });
  }

  it("shows the figures, the justification, and both decisions to finance", async () => {
    waiting("FINANCEIRO");
    await findHeading("Pedido #1034");

    const decision = screen.getByRole("region", {
      name: "Decisão do financeiro",
    });
    for (const [label, value] of [
      ["Total", "R$ 51.351,20"],
      ["Disponível", "R$ 50.299,52"],
      ["Passou", "R$ 1.051,68"],
      ["Limite de crédito", "R$ 53.000,00"],
      ["Em aberto", "R$ 2.700,48"],
      ["Vencido", "R$ 0,00"],
    ] as const) {
      expect(within(decision).getByText(label)).toBeVisible();
      expect(within(decision).getByText(value)).toBeVisible();
    }
    expect(
      within(decision).getByRole("button", { name: "Recusar" }),
    ).toBeVisible();
    expect(
      within(decision).getByRole("button", { name: "Aprovar e enviar ao ERP" }),
    ).toBeVisible();
    const justification = screen.getByRole("region", {
      name: "Justificativa do vendedor",
    });
    expect(within(justification).getByText(`“${JUSTIFICATION}”`)).toBeVisible();
    expect(
      screen.queryByText("Aguardando a decisão do financeiro."),
    ).not.toBeInTheDocument();
  });

  it("approves with the total shown and shows the order sent", async () => {
    const user = userEvent.setup();
    const { approveBodies } = waiting("FINANCEIRO");
    await findHeading("Pedido #1034");

    await user.click(
      screen.getByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(await screen.findByText("70002")).toBeVisible();
    expect(screen.getAllByText("Enviado ao ERP").length).toBeGreaterThan(0);
    expect(approveBodies).toEqual([{ confirmedTotalCents: 5_135_120 }]);
    expect(
      screen.queryByRole("region", { name: "Decisão do financeiro" }),
    ).not.toBeInTheDocument();
  });

  it("shows the queue message when the ERP could not check the approval", async () => {
    const user = userEvent.setup();
    const QUEUE_CHECK_FAILED =
      "Não foi possível conferir preços e crédito no ERP agora. O pedido continua na fila; tente de novo.";
    waiting("FINANCEIRO", {
      approve: () =>
        HttpResponse.json(
          orderBody({ ...WAITING_ORDER, message: QUEUE_CHECK_FAILED }),
        ),
    });
    await findHeading("Pedido #1034");

    await user.click(
      screen.getByRole("button", { name: "Aprovar e enviar ao ERP" }),
    );

    expect(await screen.findByText(QUEUE_CHECK_FAILED)).toBeVisible();
  });

  it("refuses with a reason in a dialog and shows the order refused", async () => {
    const user = userEvent.setup();
    const { refuseBodies } = waiting("FINANCEIRO");
    await findHeading("Pedido #1034");

    await user.click(screen.getByRole("button", { name: "Recusar" }));
    const dialog = screen.getByRole("dialog", { name: "Recusar pedido #1034" });
    expect(
      within(dialog).getByText("O vendedor vai ver o motivo no pedido."),
    ).toBeVisible();
    await user.type(
      within(dialog).getByRole("textbox", { name: "Motivo" }),
      ` ${REASON} `,
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );

    expect(await screen.findByText("Recusado pelo financeiro.")).toBeVisible();
    expect(screen.getByText(`Motivo: ${REASON}`)).toBeVisible();
    expect(refuseBodies).toEqual([{ reason: REASON }]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks for a reason and sends nothing without one", async () => {
    const user = userEvent.setup();
    const { refuseBodies } = waiting("FINANCEIRO");
    await findHeading("Pedido #1034");

    await user.click(screen.getByRole("button", { name: "Recusar" }));
    const dialog = screen.getByRole("dialog", { name: "Recusar pedido #1034" });
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );

    expect(
      within(dialog).getByText("Escreva o motivo da recusa."),
    ).toBeVisible();
    expect(refuseBodies).toEqual([]);
  });

  it("closes the dialog on Cancelar without refusing", async () => {
    const user = userEvent.setup();
    const { refuseBodies } = waiting("FINANCEIRO");
    await findHeading("Pedido #1034");

    await user.click(screen.getByRole("button", { name: "Recusar" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(refuseBodies).toEqual([]);
  });

  it("shows a refusal of the API inside the dialog", async () => {
    const user = userEvent.setup();
    waiting("FINANCEIRO", {
      refuse: () =>
        problem(409, "Só um pedido aguardando o financeiro pode ser recusado."),
    });
    await findHeading("Pedido #1034");

    await user.click(screen.getByRole("button", { name: "Recusar" }));
    const dialog = screen.getByRole("dialog", { name: "Recusar pedido #1034" });
    await user.type(
      within(dialog).getByRole("textbox", { name: "Motivo" }),
      REASON,
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );

    expect(
      await within(dialog).findByText(
        "Só um pedido aguardando o financeiro pode ser recusado.",
      ),
    ).toBeVisible();
    // Only in the dialog, not again on the page behind it.
    expect(
      screen.getAllByText(
        "Só um pedido aguardando o financeiro pode ser recusado.",
      ),
    ).toHaveLength(1);
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(
      screen.queryByText(
        "Só um pedido aguardando o financeiro pode ser recusado.",
      ),
    ).not.toBeInTheDocument();
  });

  it("explains a refusal of an order another user already decided", async () => {
    const user = userEvent.setup();
    const DECIDED = "Só um pedido aguardando o financeiro pode ser recusado.";
    let readings = 0;
    renderDetail("FINANCEIRO", "/pedidos/1034", {
      order: () => {
        readings += 1;
        return HttpResponse.json(
          orderBody(readings === 1 ? WAITING_ORDER : APPROVED_ORDER),
        );
      },
      refuse: () => problem(409, DECIDED),
    });
    await findHeading("Pedido #1034");

    await user.click(screen.getByRole("button", { name: "Recusar" }));
    const dialog = screen.getByRole("dialog", { name: "Recusar pedido #1034" });
    await user.type(
      within(dialog).getByRole("textbox", { name: "Motivo" }),
      REASON,
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Recusar pedido" }),
    );

    expect(await screen.findByText("70002")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText(DECIDED)).toBeVisible();
  });

  it("forgets the reason typed when the dialog is cancelled", async () => {
    const user = userEvent.setup();
    waiting("FINANCEIRO");
    await findHeading("Pedido #1034");

    await user.click(screen.getByRole("button", { name: "Recusar" }));
    await user.type(screen.getByRole("textbox", { name: "Motivo" }), REASON);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await user.click(screen.getByRole("button", { name: "Recusar" }));

    expect(screen.getByRole("textbox", { name: "Motivo" })).toHaveValue("");
  });

  it.each(["VENDEDOR", "GERENTE"] as const)(
    "shows %s the order waiting, without the decision",
    async (role) => {
      waiting(role);
      await findHeading("Pedido #1034");

      expect(
        screen.getByText("Aguardando a decisão do financeiro."),
      ).toBeVisible();
      expect(screen.getByText(`“${JUSTIFICATION}”`)).toBeVisible();
      expect(
        screen.queryByRole("region", { name: "Decisão do financeiro" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Aprovar e enviar ao ERP" }),
      ).not.toBeInTheDocument();
    },
  );
});

describe("a refused order", () => {
  function refused(role: UserRole) {
    return renderDetail(role, "/pedidos/1034", {
      order: () =>
        HttpResponse.json(
          orderBody({
            ...REFUSED_ORDER,
            message: `Motivo da recusa: ${REASON}`,
          }),
        ),
    });
  }

  it("shows the seller the reason and a new order for the customer", async () => {
    const user = userEvent.setup();
    const { router } = refused("VENDEDOR");
    await findHeading("Pedido #1034");

    expect(screen.getByText("Recusado pelo financeiro.")).toBeVisible();
    expect(screen.getByText(`Motivo: ${REASON}`)).toBeVisible();
    expect(screen.getByText(`“${JUSTIFICATION}”`)).toBeVisible();
    await user.click(screen.getByRole("link", { name: "Abrir pedido novo" }));

    expect(router.state.location.pathname).toBe("/pedidos/novo");
    expect(router.state.location.search).toBe("?cliente=C0003");
  });

  it("gives finance the reason without a new order", async () => {
    refused("FINANCEIRO");
    await findHeading("Pedido #1034");

    expect(screen.getByText(`Motivo: ${REASON}`)).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Abrir pedido novo" }),
    ).not.toBeInTheDocument();
  });
});
