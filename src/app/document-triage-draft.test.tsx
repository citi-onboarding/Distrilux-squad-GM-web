import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CATALOG } from "./testing/order-fixtures";
import { API_BASE_URL } from "./testing/portal-fixtures";
import { renderTriageScreen } from "./testing/render-triage-screen";
import {
  candidatesTriage,
  FOUND_CUSTOMER,
  noCustomerTriage,
  OTHER_CUSTOMER,
  orderTriage,
  reviewTriage,
  searchedCustomer,
  TRIAGE_ID,
} from "./testing/triage-fixtures";

type DraftBody = {
  customerCode: string;
  mode?: "add" | "replace";
  lines: { productCode: string; quantity: number }[];
};

function draftCreated(orderId: number, body: DraftBody) {
  return HttpResponse.json(
    {
      documentId: TRIAGE_ID,
      order: {
        id: orderId,
        status: "RASCUNHO",
        created: body.mode === undefined,
        lines: body.lines,
      },
    },
    { status: 201 },
  );
}

function renderAt({
  triage = reviewTriage() as object,
  draft = (body: DraftBody) => draftCreated(42, body),
}: {
  triage?: object;
  draft?: (body: DraftBody) => Response;
} = {}) {
  const drafts: DraftBody[] = [];
  const customerSearches: string[] = [];
  const productSearches: string[] = [];
  renderTriageScreen({
    path: `/importar/${TRIAGE_ID}`,
    handlers: [
      http.get(`${API_BASE_URL}/api/v1/documents/:id`, () =>
        HttpResponse.json(triage),
      ),
      http.post(
        `${API_BASE_URL}/api/v1/documents/:id/draft`,
        async ({ request }) => {
          const body = (await request.json()) as DraftBody;
          drafts.push(body);
          return draft(body);
        },
      ),
      http.get(`${API_BASE_URL}/api/v1/customers`, ({ request }) => {
        const q = new URL(request.url).searchParams.get("q") ?? "";
        customerSearches.push(q);
        return HttpResponse.json({
          customers: [searchedCustomer(OTHER_CUSTOMER)],
          total: 1,
          page: 1,
          pageSize: 20,
        });
      }),
      http.get(`${API_BASE_URL}/api/v1/products`, ({ request }) => {
        const q = new URL(request.url).searchParams.get("q") ?? "";
        productSearches.push(q);
        const products = CATALOG.filter((product) =>
          product.description.toLowerCase().includes(q.toLowerCase()),
        ).map((product) => ({
          code: product.code,
          description: product.description,
          unit: product.unit,
          listPriceCents: product.listPriceCents,
          metersPerRoll: product.metersPerRoll,
        }));
        return HttpResponse.json({
          products,
          total: products.length,
          page: 1,
          pageSize: 20,
        });
      }),
    ],
  });
  return { drafts, customerSearches, productSearches };
}

function createDraftButton() {
  return screen.findByRole("button", { name: "Criar rascunho" });
}

/** Checks the line to review with a quantity and removes the line without a product. */
async function reviewEveryLine(quantity = "3") {
  const field = await screen.findByLabelText(
    "Quantidade de Cabo flexível 2,5mm² 750V",
  );
  await userEvent.clear(field);
  await userEvent.type(field, quantity);
  await userEvent.click(
    screen.getByRole("checkbox", {
      name: "Conferido: Cabo flexível 2,5mm² 750V",
    }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Remover Abraçadeira de nylon" }),
  );
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:pdf-enviado");
  URL.revokeObjectURL = vi.fn();
});

describe("lines read", () => {
  it("shows each line with its catalog product and situation", async () => {
    renderAt();

    const table = await screen.findByRole("table", { name: "Itens lidos · 3" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent("Tomada 2P+T 10A branca");
    expect(rows[0]).toHaveTextContent("P00047");
    expect(rows[0]).toHaveTextContent("Conferido");
    expect(rows[1]).toHaveTextContent("250 metros");
    expect(rows[1]).toHaveTextContent("Revisar");
    expect(rows[1]).toHaveTextContent(
      "Pedido em metros; o produto é vendido em rolos.",
    );
    expect(rows[2]).toHaveTextContent("Abraçadeira de nylon");
    expect(rows[2]).toHaveTextContent("Sem produto do catálogo");
  });
});

describe("customer of the triage", () => {
  it("lets the seller choose among the candidates", async () => {
    const { drafts } = renderAt({ triage: candidatesTriage() });

    expect(
      await screen.findByText(
        "O documento não tem CNPJ. Ele cita “Elétrica Fictícia”. Escolha o cliente:",
      ),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("radio", {
        name: "Comercial Fictícia Dois (C0002)",
      }),
    );
    await reviewEveryLine();
    await userEvent.click(await createDraftButton());

    expect(drafts[0]?.customerCode).toBe("C0002");
  });

  it("searches another customer inside the portfolio", async () => {
    const { drafts, customerSearches } = renderAt();

    await userEvent.click(
      await screen.findByRole("button", { name: "Buscar outro cliente…" }),
    );
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Buscar cliente" }),
      "Fictícia{Enter}",
    );
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Escolher Comercial Fictícia Dois",
      }),
    );
    expect(
      screen.getByText("Cliente escolhido: Comercial Fictícia Dois (C0002)"),
    ).toBeInTheDocument();
    await reviewEveryLine();
    await userEvent.click(await createDraftButton());

    expect(customerSearches).toEqual(["Fictícia"]);
    expect(drafts[0]?.customerCode).toBe("C0002");
  });

  it("asks for a search when no customer was found", async () => {
    renderAt({ triage: noCustomerTriage() });

    expect(
      await screen.findByText("Nenhum cliente encontrado. Busque o cliente:"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: "Buscar cliente" }),
    ).toBeInTheDocument();
  });
});

describe("create the draft", () => {
  it("sends the customer and the reviewed lines, never a price", async () => {
    const { drafts } = renderAt();

    await reviewEveryLine("3");
    await userEvent.click(await createDraftButton());

    expect(
      await screen.findByText("Rascunho criado: pedido 42"),
    ).toBeInTheDocument();
    expect(drafts).toEqual([
      {
        customerCode: FOUND_CUSTOMER.code,
        lines: [
          { productCode: "P00047", quantity: 10 },
          { productCode: "P00002", quantity: 3 },
        ],
      },
    ]);
    expect(
      screen.getByRole("link", { name: "Abrir o rascunho" }),
    ).toHaveAttribute("href", "/pedidos/novo?cliente=C0001");
  });

  it("stays disabled, saying what is missing, until every line is reviewed", async () => {
    renderAt({ triage: noCustomerTriage() });

    const button = await createDraftButton();
    expect(button).toBeDisabled();
    expect(screen.getByText("Escolha o cliente.")).toBeInTheDocument();
    expect(
      screen.getByText("Confira as linhas marcadas para revisão."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Escolha um produto ou remova as linhas sem produto."),
    ).toBeInTheDocument();
  });

  it("keeps a line to review disabled until it is checked", async () => {
    renderAt();

    const field = await screen.findByLabelText(
      "Quantidade de Cabo flexível 2,5mm² 750V",
    );
    await userEvent.type(field, "3");
    await userEvent.click(
      screen.getByRole("button", { name: "Remover Abraçadeira de nylon" }),
    );

    expect(await createDraftButton()).toBeDisabled();
    expect(
      screen.getByText("Confira as linhas marcadas para revisão."),
    ).toBeInTheDocument();
  });

  it("keeps a checked line with an invalid quantity disabled", async () => {
    renderAt();

    await reviewEveryLine("0");

    expect(await createDraftButton()).toBeDisabled();
    expect(
      screen.getByText("Confira as linhas marcadas para revisão."),
    ).toBeInTheDocument();
  });

  it("lets the seller choose a product for a line without one", async () => {
    const { drafts, productSearches } = renderAt();

    await userEvent.click(
      await screen.findByRole("button", {
        name: "Escolher produto para Abraçadeira de nylon",
      }),
    );
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Buscar produto" }),
      "tomada{Enter}",
    );
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Escolher P00047 · Tomada 2P+T 10A branca",
      }),
    );
    const field = screen.getByLabelText("Quantidade de Abraçadeira de nylon");
    await userEvent.clear(field);
    await userEvent.type(field, "5");
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Conferido: Abraçadeira de nylon" }),
    );
    const cable = screen.getByLabelText(
      "Quantidade de Cabo flexível 2,5mm² 750V",
    );
    await userEvent.clear(cable);
    await userEvent.type(cable, "3");
    await userEvent.click(
      screen.getByRole("checkbox", {
        name: "Conferido: Cabo flexível 2,5mm² 750V",
      }),
    );
    await userEvent.click(await createDraftButton());

    expect(productSearches).toEqual(["tomada"]);
    expect(drafts[0]?.lines).toEqual([
      { productCode: "P00047", quantity: 10 },
      { productCode: "P00002", quantity: 3 },
      { productCode: "P00047", quantity: 5 },
    ]);
  });

  it("shows a triage already drafted with its order instead of the button", async () => {
    renderAt({
      triage: orderTriage({
        status: { kind: "draft_created", label: "Rascunho criado: pedido 42" },
      }),
    });

    expect(
      await screen.findByRole("link", { name: "Abrir o rascunho" }),
    ).toHaveAttribute("href", "/pedidos/novo?cliente=C0001");
    expect(
      screen.queryByRole("button", { name: "Criar rascunho" }),
    ).not.toBeInTheDocument();
  });
});

describe("refusals of the draft", () => {
  const openDraft = () =>
    HttpResponse.json(
      {
        status: 409,
        detail: "O cliente já tem um pedido aberto.",
        openOrder: { id: 17, status: "RASCUNHO" },
      },
      { status: 409 },
    );

  it("asks to add to the open draft, then sends add", async () => {
    const { drafts } = renderAt({
      draft: (body) =>
        body.mode === undefined ? openDraft() : draftCreated(17, body),
    });

    await reviewEveryLine();
    await userEvent.click(await createDraftButton());
    const dialog = await screen.findByRole("dialog", {
      name: "Esse cliente já tem um pedido em montagem (pedido 17).",
    });
    expect(
      within(dialog).getByRole("link", { name: "Ver o rascunho" }),
    ).toHaveAttribute("href", "/pedidos/novo?cliente=C0001");
    expect(
      within(dialog).getByRole("link", { name: "Ver o rascunho" }),
    ).toHaveAttribute("target", "_blank");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Acrescentar ao pedido" }),
    );

    expect(
      await screen.findByText("Rascunho criado: pedido 17"),
    ).toBeInTheDocument();
    expect(drafts.map((body) => body.mode)).toEqual([undefined, "add"]);
  });

  it("sends replace when the seller replaces the items", async () => {
    const { drafts } = renderAt({
      draft: (body) =>
        body.mode === undefined ? openDraft() : draftCreated(17, body),
    });

    await reviewEveryLine();
    await userEvent.click(await createDraftButton());
    await userEvent.click(
      await screen.findByRole("button", { name: "Substituir os itens" }),
    );

    expect(
      await screen.findByText("Rascunho criado: pedido 17"),
    ).toBeInTheDocument();
    expect(drafts.map((body) => body.mode)).toEqual([undefined, "replace"]);
  });

  it("closes the dialog on cancel without sending", async () => {
    const { drafts } = renderAt({ draft: () => openDraft() });

    await reviewEveryLine();
    await userEvent.click(await createDraftButton());
    await userEvent.click(
      await screen.findByRole("button", { name: "Cancelar" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(drafts).toHaveLength(1);
  });

  it("shows the API's sentence and the order for an open order that is not a draft", async () => {
    renderAt({
      draft: () =>
        HttpResponse.json(
          {
            status: 409,
            detail:
              "O pedido aberto do cliente não é um rascunho e não pode ser alterado.",
            openOrder: { id: 18, status: "BLOQUEADO_CREDITO" },
          },
          { status: 409 },
        ),
    });

    await reviewEveryLine();
    await userEvent.click(await createDraftButton());

    expect(
      await screen.findByText(
        "O pedido aberto do cliente não é um rascunho e não pode ser alterado.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver o pedido 18" }),
    ).toHaveAttribute("href", "/pedidos/18");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the order a document already became", async () => {
    renderAt({
      draft: () =>
        HttpResponse.json(
          {
            status: 409,
            detail: "Este documento já virou o pedido 40.",
            draftOrder: { id: 40 },
          },
          { status: 409 },
        ),
    });

    await reviewEveryLine();
    await userEvent.click(await createDraftButton());

    expect(
      await screen.findByText("Este documento já virou o pedido 40."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver o pedido 40" }),
    ).toHaveAttribute("href", "/pedidos/40");
  });

  it("refuses a customer of another portfolio (RN-08)", async () => {
    renderAt({
      draft: () =>
        HttpResponse.json(
          { status: 403, detail: "Cliente fora da carteira." },
          { status: 403 },
        ),
    });

    await reviewEveryLine();
    await userEvent.click(await createDraftButton());

    expect(
      await screen.findByText(
        "Esse cliente é de outra carteira. Escolha um cliente da sua carteira.",
      ),
    ).toBeInTheDocument();
  });

  it.each([
    [422, "O produto P00002 está inativo."],
    [400, "A quantidade precisa ser um número inteiro."],
  ])("shows the API's sentence for a %i", async (status, detail) => {
    renderAt({
      draft: () => HttpResponse.json({ status, detail }, { status }),
    });

    await reviewEveryLine();
    await userEvent.click(await createDraftButton());

    expect(await screen.findByText(detail)).toBeInTheDocument();
  });
});
