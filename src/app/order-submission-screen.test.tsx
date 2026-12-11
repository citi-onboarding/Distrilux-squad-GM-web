import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import {
  createFakeOrdersApi,
  SENT_MESSAGE,
  type FakeOrdersApiOptions,
} from "./testing/order-fixtures";
import { ORDER_PATH, renderOrderScreen } from "./testing/render-order-screen";

const PRICES_CHANGED =
  "Os preços de alguns itens mudaram no ERP. Confira o novo total e envie de novo.";
const CHANGED_WHILE_CHECKED =
  "O pedido mudou enquanto era conferido. Confira e envie de novo.";
/** The draft as read again after the sending: another tab had changed it. */
const CHANGED_IN_ANOTHER_TAB = { totalCents: 2_800 };
/** The order as read again: another tab had sent it. */
const SENT_BY_ANOTHER_TAB = {
  status: "ENVIADO",
  erpNumber: 70_002,
  message: "Pedido enviado ao ERP com o número 70002.",
};
function renderOrder(options: FakeOrdersApiOptions = {}) {
  return renderOrderScreen("VENDEDOR", ORDER_PATH, options);
}

/** 2 × Tomada 2P+T 10A branca (R$ 12,90): R$ 25,80. */
const TWO_SOCKETS = [{ productCode: "P00047", quantity: 2 }];

async function sendButton() {
  return screen.findByRole("button", { name: "Enviar ao ERP" });
}

function submissions(api: ReturnType<typeof createFakeOrdersApi>) {
  return api.requests.filter((r) => r.path === "/api/v1/orders/1/submit");
}

function openings(api: ReturnType<typeof createFakeOrdersApi>) {
  return api.requests.filter(
    (r) => r.method === "POST" && r.path === "/api/v1/orders",
  );
}

describe("sending the order to the ERP", () => {
  it("sends the total shown and shows the outcome", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({ lines: TWO_SOCKETS });

    await user.click(await sendButton());

    expect(await screen.findByText(SENT_MESSAGE)).toBeVisible();
    expect(submissions(api)).toEqual([
      expect.objectContaining({ body: { confirmedTotalCents: 2_580 } }),
    ]);
  });

  it("waits for the ERP without a second sending or a change to the items", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({ lines: TWO_SOCKETS, submitDelayMs: 200 });

    await user.click(await sendButton());

    const waiting = await screen.findByRole("button", {
      name: "Enviando ao ERP...",
    });
    expect(waiting).toBeDisabled();
    expect(
      screen.getByRole("textbox", {
        name: "Quantidade de Tomada 2P+T 10A branca no pedido",
      }),
    ).toHaveAttribute("readonly");
    await user.click(waiting);
    expect(await screen.findByText(SENT_MESSAGE)).toBeVisible();
    expect(submissions(api)).toHaveLength(1);
  });

  it("is unavailable for an order without items", async () => {
    renderOrder();

    expect(await sendButton()).toBeDisabled();
  });

  it("is unavailable for a customer who may not order", async () => {
    renderOrder({
      lines: TWO_SOCKETS,
      openedOrder: {
        credit: {
          availableCents: 500_000,
          availableAfterCents: 497_420,
          exceedsByCents: 0,
          canOrder: false,
          orderBlock: {
            reason: "BLOQUEADO",
            message: "Cliente bloqueado no ERP.",
          },
        },
      },
    });

    expect(await sendButton()).toBeDisabled();
  });

  it("stays available above the synchronized credit, for the ERP to decide", async () => {
    renderOrder({
      availableCents: 1_000,
      lines: TWO_SOCKETS,
    });

    expect(await sendButton()).toBeEnabled();
    expect(screen.getByText(/Passa do limite/)).toBeVisible();
  });

  it("shows the new total and the editable draft when prices changed", async () => {
    const user = userEvent.setup();
    renderOrder({
      lines: TWO_SOCKETS,
      submitAnswers: [
        {
          order: {
            status: "RASCUNHO",
            message: PRICES_CHANGED,
            totalCents: 2_800,
          },
        },
      ],
    });

    await user.click(await sendButton());

    expect(await screen.findByText(PRICES_CHANGED)).toBeVisible();
    const summary = screen.getByRole("region", { name: "Resumo do pedido" });
    expect(within(summary).getByText("R$ 28,00")).toBeVisible();
    expect(
      screen.getByRole("textbox", {
        name: "Quantidade de Tomada 2P+T 10A branca no pedido",
      }),
    ).not.toHaveAttribute("readonly");
    expect(await sendButton()).toBeEnabled();
  });

  it("shows a refusal and keeps the draft editable", async () => {
    const user = userEvent.setup();
    const refusal =
      "O pedido tem produtos inativos: P00009. Remova-os antes de enviar.";
    renderOrder({
      lines: TWO_SOCKETS,
      submitAnswers: [{ problem: 422, detail: refusal }],
    });

    await user.click(await sendButton());

    expect(await screen.findByText(refusal)).toBeVisible();
    expect(await sendButton()).toBeEnabled();
  });

  it("opens the order again after a conflict", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({
      lines: TWO_SOCKETS,
      submitAnswers: [{ problem: 409, detail: CHANGED_WHILE_CHECKED }],
      reopenedOrder: CHANGED_IN_ANOTHER_TAB,
    });

    await user.click(await sendButton());

    expect(await screen.findByText(CHANGED_WHILE_CHECKED)).toBeVisible();
    await waitFor(() => expect(openings(api)).toHaveLength(2));
    expect(
      await within(
        screen.getByRole("region", { name: "Resumo do pedido" }),
      ).findByText("R$ 28,00"),
    ).toBeVisible();
  });

  it("shows a failure without an answer and opens the order again", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({
      lines: TWO_SOCKETS,
      submitAnswers: ["network"],
      reopenedOrder: CHANGED_IN_ANOTHER_TAB,
    });

    await user.click(await sendButton());

    expect(
      await screen.findByText(
        "Não foi possível enviar o pedido. Tente de novo.",
      ),
    ).toBeVisible();
    await waitFor(() => expect(openings(api)).toHaveLength(2));
    expect(
      await within(
        screen.getByRole("region", { name: "Resumo do pedido" }),
      ).findByText("R$ 28,00"),
    ).toBeVisible();
  });

  it("shows a 403 refusal and keeps the draft editable", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({
      lines: TWO_SOCKETS,
      submitAnswers: [
        { problem: 403, detail: "Cliente fora da sua carteira." },
      ],
    });

    await user.click(await sendButton());

    expect(
      await screen.findByText("Cliente fora da sua carteira."),
    ).toBeVisible();
    expect(
      screen.getByRole("textbox", {
        name: "Quantidade de Tomada 2P+T 10A branca no pedido",
      }),
    ).not.toHaveAttribute("readonly");
    expect(openings(api)).toHaveLength(1);
  });

  it("hides the refusal once a change to the draft is saved", async () => {
    const user = userEvent.setup();
    const refusal =
      "O pedido tem produtos inativos: P00050. Remova-os antes de enviar.";
    renderOrder({
      lines: [...TWO_SOCKETS, { productCode: "P00050", quantity: 1 }],
      submitAnswers: [{ problem: 422, detail: refusal }],
    });
    await user.click(await sendButton());
    expect(await screen.findByText(refusal)).toBeVisible();

    await user.click(
      screen.getByRole("button", { name: /Remover Interruptor paralelo/ }),
    );

    await waitFor(() =>
      expect(screen.queryByText(refusal)).not.toBeInTheDocument(),
    );
  });

  it("saves a quantity typed right before sending, and sends the new total", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({ lines: TWO_SOCKETS, changeDelayMs: 100 });
    const button = await sendButton();
    const quantity = screen.getByRole("textbox", {
      name: "Quantidade de Tomada 2P+T 10A branca no pedido",
    });

    await user.clear(quantity);
    await user.type(quantity, "5");
    await user.click(button);

    expect(await screen.findByText(SENT_MESSAGE)).toBeVisible();
    const paths = api.requests.map((r) => r.path);
    expect(paths.indexOf("/api/v1/orders/1/items/P00047")).toBeLessThan(
      paths.indexOf("/api/v1/orders/1/submit"),
    );
    expect(submissions(api)).toEqual([
      expect.objectContaining({ body: { confirmedTotalCents: 6_450 } }),
    ]);
  });
});

const ORDER_HEADING = "Pedido #1 · Distribuidora Casa Forte EIRELI";
const BLOCKED_BY_CREDIT =
  "Pedido bloqueado por crédito: o total passa do disponível.";
const OUTAGE =
  "O ERP não confirmou o pedido. Tente de novo: reenviar não cria pedido em dobro.";

/** Sprint plan, screen 5: R$ 51.351,20 against R$ 50.299,52 available. */
const BLOCKED_ORDER = {
  status: "BLOQUEADO_CREDITO",
  totalCents: 5_135_120,
  message: BLOCKED_BY_CREDIT,
  creditCheck: {
    limitCents: 5_300_000,
    openCents: 270_048,
    overdueCents: 0,
    availableCents: 5_029_952,
    totalCents: 5_135_120,
    exceedsByCents: 105_168,
  },
};

/** Sprint plan, screen 6: R$ 49.958,00 sent, R$ 341,52 left. */
const SENT_ORDER = {
  status: "ENVIADO",
  erpNumber: 70_001,
  message: SENT_MESSAGE,
  totalCents: 4_995_800,
  credit: {
    availableCents: 5_029_952,
    availableAfterCents: 34_152,
    exceedsByCents: 0,
    canOrder: true,
    orderBlock: null,
  },
};

async function findOrderHeading(name = ORDER_HEADING) {
  return screen.findByRole("heading", { level: 1, name });
}

function summary() {
  return screen.getByRole("region", { name: "Resumo do pedido" });
}

function expectReadOnly() {
  expect(
    screen.queryByRole("searchbox", { name: "Buscar produto" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("textbox", {
      name: "Quantidade de Tomada 2P+T 10A branca no pedido",
    }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /Remover/ }),
  ).not.toBeInTheDocument();
  expect(screen.getByText("Tomada 2P+T 10A branca")).toBeVisible();
}

describe("an order blocked by credit", () => {
  it("shows the figures that blocked it, read-only", async () => {
    renderOrder({ lines: TWO_SOCKETS, openedOrder: BLOCKED_ORDER });

    await findOrderHeading();
    expect(screen.getByText("Bloqueado por crédito")).toBeVisible();
    expect(screen.getByText(BLOCKED_BY_CREDIT)).toBeVisible();
    const figures = within(summary());
    expect(figures.getByText("Limite de crédito")).toBeVisible();
    expect(figures.getByText("R$ 53.000,00")).toBeVisible();
    expect(figures.getByText("Em aberto")).toBeVisible();
    expect(figures.getByText("R$ 2.700,48")).toBeVisible();
    expect(figures.getByText("Vencido")).toBeVisible();
    expect(figures.getByText("Disponível")).toBeVisible();
    expect(figures.getByText("R$ 50.299,52")).toBeVisible();
    expect(figures.getByText("Total do pedido")).toBeVisible();
    expect(figures.getByText("R$ 51.351,20")).toBeVisible();
    expect(figures.getByText("Passou do limite")).toBeVisible();
    expect(figures.getByText("R$ 1.051,68")).toBeVisible();
    expectReadOnly();
    expect(
      screen.queryByRole("button", { name: "Enviar ao ERP" }),
    ).not.toBeInTheDocument();
  });

  it("reopens it as an editable draft to adjust", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({
      lines: TWO_SOCKETS,
      openedOrder: BLOCKED_ORDER,
    });
    await findOrderHeading();

    await user.click(screen.getByRole("button", { name: "Ajustar pedido" }));

    expect(
      await findOrderHeading("Novo pedido · Distribuidora Casa Forte EIRELI"),
    ).toBeVisible();
    expect(screen.getByText("Pedido reaberto para ajuste.")).toBeVisible();
    expect(
      screen.getByRole("textbox", {
        name: "Quantidade de Tomada 2P+T 10A branca no pedido",
      }),
    ).toBeVisible();
    expect(
      api.requests.filter((r) => r.path === "/api/v1/orders/1/reopen"),
    ).toHaveLength(1);
  });
});

describe("forwarding a blocked order to finance", () => {
  const JUSTIFICATION_FIELD = "Justificativa para o financeiro";

  function forwards(api: ReturnType<typeof createFakeOrdersApi>) {
    return api.requests.filter((r) => r.path === "/api/v1/orders/1/forward");
  }

  it("forwards it with the justification and shows it waiting for finance", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({
      lines: TWO_SOCKETS,
      openedOrder: BLOCKED_ORDER,
    });
    await findOrderHeading();

    await user.type(
      screen.getByRole("textbox", { name: JUSTIFICATION_FIELD }),
      "  Cliente antigo, paga em dia ",
    );
    await user.click(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    );

    expect(await screen.findByText("Aguardando financeiro")).toBeVisible();
    expect(screen.getByText("Pedido encaminhado ao financeiro.")).toBeVisible();
    expect(forwards(api).map((r) => r.body)).toEqual([
      { justification: "Cliente antigo, paga em dia" },
    ]);
    expect(
      screen.queryByRole("button", { name: "Encaminhar ao financeiro" }),
    ).not.toBeInTheDocument();
    expectReadOnly();
  });

  it("asks for a justification and sends nothing without one", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({
      lines: TWO_SOCKETS,
      openedOrder: BLOCKED_ORDER,
    });
    await findOrderHeading();

    await user.type(
      screen.getByRole("textbox", { name: JUSTIFICATION_FIELD }),
      "   ",
    );
    await user.click(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    );

    expect(
      await screen.findByText("Escreva a justificativa para encaminhar."),
    ).toBeVisible();
    expect(
      screen.getByRole("textbox", { name: JUSTIFICATION_FIELD }),
    ).toHaveAccessibleDescription("Escreva a justificativa para encaminhar.");
    expect(forwards(api)).toEqual([]);
  });

  it("shows the API's refusal and keeps the order blocked", async () => {
    const user = userEvent.setup();
    renderOrder({
      lines: TWO_SOCKETS,
      openedOrder: BLOCKED_ORDER,
      forwardAnswer: {
        problem: 409,
        detail:
          "Só um pedido bloqueado por crédito pode ser encaminhado ao financeiro.",
      },
    });
    await findOrderHeading();

    await user.type(
      screen.getByRole("textbox", { name: JUSTIFICATION_FIELD }),
      "Cliente antigo",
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
});

describe("a forward that fails without an answer", () => {
  it("says the forward failed, not the sending", async () => {
    const user = userEvent.setup();
    renderOrder({
      lines: TWO_SOCKETS,
      openedOrder: BLOCKED_ORDER,
      forwardAnswer: "network",
    });
    await findOrderHeading();

    await user.type(
      screen.getByRole("textbox", { name: "Justificativa para o financeiro" }),
      "Cliente antigo",
    );
    await user.click(
      screen.getByRole("button", { name: "Encaminhar ao financeiro" }),
    );

    expect(
      await screen.findByText(
        "Não foi possível encaminhar o pedido. Tente de novo.",
      ),
    ).toBeVisible();
  });
});

describe("an order sent to the ERP", () => {
  it("shows the ERP number, the credit after the order, and where to go next", async () => {
    renderOrder({ lines: TWO_SOCKETS, openedOrder: SENT_ORDER });

    await findOrderHeading();
    expect(screen.getByText("Enviado ao ERP")).toBeVisible();
    const figures = within(summary());
    expect(figures.getByText("Nº no ERP")).toBeVisible();
    expect(figures.getByText("70001")).toBeVisible();
    expect(figures.getByText("Total do pedido")).toBeVisible();
    expect(figures.getByText("R$ 49.958,00")).toBeVisible();
    expect(figures.getByText("Disponível após o pedido")).toBeVisible();
    expect(figures.getByText("R$ 341,52")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Voltar para o cliente" }),
    ).toHaveAttribute("href", "/clientes/C0004");
    expect(screen.getByRole("link", { name: "Novo pedido" })).toHaveAttribute(
      "href",
      "/pedidos/novo?cliente=C0004",
    );
    expectReadOnly();
  });

  it("opens a new draft on Novo pedido", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({ lines: TWO_SOCKETS });
    await user.click(await sendButton());
    await findOrderHeading();

    await user.click(screen.getByRole("link", { name: "Novo pedido" }));

    expect(
      await findOrderHeading("Novo pedido · Distribuidora Casa Forte EIRELI"),
    ).toBeVisible();
    expect(openings(api)).toHaveLength(2);
    expect(screen.getByText("Itens do pedido (0/50)")).toBeVisible();
  });

  it("shows the sent order right after sending", async () => {
    const user = userEvent.setup();
    renderOrder({ lines: TWO_SOCKETS });

    await user.click(await sendButton());

    expect(await findOrderHeading()).toBeVisible();
    expect(screen.getByText("Enviado ao ERP")).toBeVisible();
    expect(within(summary()).getByText("70001")).toBeVisible();
  });
});

describe("a sending error and an unfinished sending", () => {
  it("shows the API's message and tries again with the total shown", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({
      lines: TWO_SOCKETS,
      openedOrder: { status: "ERRO_ENVIO", message: OUTAGE },
    });
    await findOrderHeading();
    expect(screen.getByText(OUTAGE)).toBeVisible();
    expect(screen.getByText("Erro de envio")).toBeVisible();
    expectReadOnly();

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(await screen.findByText("Enviado ao ERP")).toBeVisible();
    expect(submissions(api)).toEqual([
      expect.objectContaining({ body: { confirmedTotalCents: 2_580 } }),
    ]);
  });

  it("shows an order still sending and reads it again on Atualizar", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder({
      lines: TWO_SOCKETS,
      openedOrder: { status: "ENVIANDO" },
      reopenedOrder: SENT_BY_ANOTHER_TAB,
    });
    await findOrderHeading();
    expect(screen.getByText("Enviando ao ERP...")).toBeVisible();
    expectReadOnly();

    await user.click(screen.getByRole("button", { name: "Atualizar" }));

    expect(await screen.findByText("Enviado ao ERP")).toBeVisible();
    expect(openings(api)).toHaveLength(2);
  });
});

describe("a status change", () => {
  it("moves the focus to the heading of the sent order", async () => {
    const user = userEvent.setup();
    renderOrder({ lines: TWO_SOCKETS });

    await user.click(await sendButton());

    expect(await findOrderHeading()).toHaveFocus();
  });

  it("moves the focus to the heading of the reopened draft", async () => {
    const user = userEvent.setup();
    renderOrder({ lines: TWO_SOCKETS, openedOrder: BLOCKED_ORDER });
    await findOrderHeading();

    await user.click(screen.getByRole("button", { name: "Ajustar pedido" }));

    expect(
      await findOrderHeading("Novo pedido · Distribuidora Casa Forte EIRELI"),
    ).toHaveFocus();
  });

  it("does not move the focus when the screen opens", async () => {
    renderOrder({ lines: TWO_SOCKETS, openedOrder: BLOCKED_ORDER });

    expect(await findOrderHeading()).not.toHaveFocus();
  });
});
