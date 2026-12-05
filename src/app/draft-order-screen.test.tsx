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
import { ACTIVE_PROFILE } from "./testing/customer-fixtures";
import {
  BLOCKED_MESSAGE,
  createFakeOrdersApi,
  fiftyProducts,
  type FakeOrdersApiOptions,
} from "./testing/order-fixtures";
import {
  API_BASE_URL,
  freshSyncStatusHandler,
  TEST_USERS,
} from "./testing/portal-fixtures";

const ORDER_PATH = "/pedidos/novo?cliente=C0004";
const HEADING = "Novo pedido · Distribuidora Casa Forte EIRELI";

function renderOrder(
  role: UserRole = "VENDEDOR",
  path = ORDER_PATH,
  options: FakeOrdersApiOptions = {},
) {
  const api = createFakeOrdersApi(options);
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    freshSyncStatusHandler(),
    http.get(`${API_BASE_URL}/api/v1/customers/:code`, () =>
      HttpResponse.json({ ...ACTIVE_PROFILE, code: "C0004" }),
    ),
    ...api.handlers,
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
  return { api, router };
}

async function findOrder() {
  return screen.findByRole("heading", { level: 1, name: HEADING });
}

function searchField() {
  return screen.getByRole("searchbox", { name: "Buscar produto" });
}

async function search(text: string) {
  const user = userEvent.setup();
  await user.type(searchField(), text);
  return user;
}

// The list is looked up on every try: a new search replaces it.
async function findResult(code: string): Promise<HTMLElement> {
  let item: HTMLElement | undefined;
  await waitFor(() => {
    const list = screen.getByRole("list", { name: "Produtos encontrados" });
    item = within(list)
      .getAllByRole("listitem")
      .find((li) => within(li).queryByText(code) !== null);
    expect(item).toBeDefined();
  });
  return item as HTMLElement;
}

function itemsTable() {
  return screen.getByRole("table", { name: "Itens do pedido" });
}

function itemRows() {
  return within(itemsTable()).getAllByRole("row").slice(1);
}

function itemChanges(
  requests: { method: string; path: string; body: unknown }[],
) {
  return requests
    .filter((r) => r.path.startsWith("/api/v1/orders/1"))
    .map((r) => [r.method, r.path, r.body]);
}

describe("opening the draft order screen", () => {
  it("opens the customer's draft with the time of the last save", async () => {
    const { api } = renderOrder();

    await findOrder();

    expect(api.requests[0]).toMatchObject({
      method: "POST",
      body: { customerCode: "C0004" },
    });
    expect(
      screen.getByRole("link", { name: "Distribuidora Casa Forte EIRELI" }),
    ).toHaveAttribute("href", "/clientes/C0004");
    expect(
      screen.getByText("Rascunho #1 salvo automaticamente às 10:15"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Nenhum item ainda. Busque um produto acima."),
    ).toBeInTheDocument();
  });

  it("resumes a draft with its items", async () => {
    renderOrder("GERENTE", ORDER_PATH, {
      lines: [
        { productCode: "P00002", quantity: 4 },
        { productCode: "P00047", quantity: 15 },
      ],
    });

    await findOrder();

    expect(
      screen.getByRole("heading", { name: "Itens do pedido (2/50)" }),
    ).toBeInTheDocument();
    expect(itemRows()).toHaveLength(2);
  });

  it("asks for a customer when the address has none, without opening a draft", async () => {
    const { api } = renderOrder("VENDEDOR", "/pedidos/novo");

    expect(
      await screen.findByText(
        "Escolha um cliente na tela Clientes para montar um pedido.",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("main")).getByRole("link", {
        name: "Ir para Clientes",
      }),
    ).toHaveAttribute("href", "/clientes");
    expect(api.requests).toHaveLength(0);
  });

  it.each([
    {
      status: 409,
      detail: BLOCKED_MESSAGE,
      link: "Voltar para o cliente",
      href: "/clientes/C0004",
    },
    {
      status: 403,
      detail: "Este registro é de outra carteira.",
      link: "Voltar para Clientes",
      href: "/clientes",
    },
    {
      status: 404,
      detail: "Cliente não encontrado.",
      link: "Voltar para Clientes",
      href: "/clientes",
    },
  ])(
    "shows the refusal $status with a link back",
    async ({ status, detail, link, href }) => {
      renderOrder("VENDEDOR", ORDER_PATH, {
        openStatus: status,
        openDetail: detail,
      });

      expect(await screen.findByText(detail)).toBeInTheDocument();
      expect(
        within(screen.getByRole("main")).getByRole("link", { name: link }),
      ).toHaveAttribute("href", href);
      expect(
        screen.queryByRole("searchbox", { name: "Buscar produto" }),
      ).not.toBeInTheDocument();
    },
  );

  it("offers a retry when opening fails", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder("VENDEDOR", ORDER_PATH, { openFailures: 1 });

    expect(
      await screen.findByText("Não foi possível abrir o pedido."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    await findOrder();
    expect(
      api.requests.filter((r) => r.path === "/api/v1/orders"),
    ).toHaveLength(2);
  });

  it("denies finance", async () => {
    const { api } = renderOrder("FINANCEIRO");

    expect(
      await screen.findByText("Você não tem acesso a esta página"),
    ).toBeInTheDocument();
    expect(api.requests).toHaveLength(0);
  });
});

describe("product search", () => {
  it("searches once after a pause and lists the products with their price", async () => {
    const { api } = renderOrder();
    await findOrder();

    expect(searchField()).toHaveAttribute(
      "placeholder",
      "Buscar produto por código ou descrição",
    );
    await search("cabo flex");
    const result = await findResult("P00002");

    expect(
      api.requests.filter((r) => r.path === "/api/v1/products"),
    ).toHaveLength(1);
    expect(
      api.requests.find((r) => r.path === "/api/v1/products")?.search.get("q"),
    ).toBe("cabo flex");
    expect(
      within(result).getByText("Cabo flexível 2,5mm² 750V"),
    ).toBeInTheDocument();
    expect(within(result).getByText("RL")).toBeInTheDocument();
    expect(within(result).getByText("R$ 299,00")).toBeInTheDocument();
  });

  it("does not search with one character", async () => {
    const { api } = renderOrder();
    await findOrder();

    await search("c");
    await new Promise((resolve) => setTimeout(resolve, 500));

    expect(
      api.requests.filter((r) => r.path === "/api/v1/products"),
    ).toHaveLength(0);
  });

  it("says when nothing is found", async () => {
    renderOrder();
    await findOrder();

    await search("zzz");

    expect(
      await screen.findByText("Nenhum produto encontrado."),
    ).toBeInTheDocument();
  });

  it("asks to refine the search when more than 20 match", async () => {
    renderOrder("VENDEDOR", ORDER_PATH, { catalog: fiftyProducts() });
    await findOrder();

    await search("peça");

    expect(
      await screen.findByText("Mostrando 20 de 51 produtos. Refine a busca."),
    ).toBeInTheDocument();
  });

  it("says when the search fails", async () => {
    renderOrder();
    await findOrder();
    server.use(
      http.get(`${API_BASE_URL}/api/v1/products`, () =>
        HttpResponse.json({ status: 500 }, { status: 500 }),
      ),
    );

    await search("cabo");

    expect(
      await screen.findByText("Não foi possível buscar produtos."),
    ).toBeInTheDocument();
  });
});

describe("adding products", () => {
  it("adds a quantity of a product sold by unit, which has no meters choice", async () => {
    const { api } = renderOrder();
    await findOrder();
    const user = await search("tomada");
    const result = await findResult("P00047");

    expect(
      within(result).queryByRole("radio", { name: "Metros" }),
    ).not.toBeInTheDocument();
    const quantity = within(result).getByRole("textbox", {
      name: "Quantidade de Tomada 2P+T 10A branca",
    });
    await user.clear(quantity);
    await user.type(quantity, "10");
    await user.click(within(result).getByRole("button", { name: "Adicionar" }));

    await waitFor(() => expect(itemRows()).toHaveLength(1));
    expect(itemChanges(api.requests)).toEqual([
      [
        "POST",
        "/api/v1/orders/1/items",
        { productCode: "P00047", quantity: 10 },
      ],
    ]);
  });

  it("converts meters to whole rolls and shows the notice for the customer", async () => {
    const { api } = renderOrder();
    await findOrder();
    const user = await search("cabo");
    const result = await findResult("P00002");

    await user.click(within(result).getByRole("radio", { name: "Metros" }));
    const quantity = within(result).getByRole("textbox", {
      name: "Metros de Cabo flexível 2,5mm² 750V",
    });
    await user.clear(quantity);
    await user.type(quantity, "350");
    await user.click(within(result).getByRole("button", { name: "Adicionar" }));

    expect(
      await screen.findByText("350 m viram 4 rolos (400 m). Avise o cliente."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: "Conversão para rolos" }),
    ).toHaveTextContent("350 m viram 4 rolos");
    expect(itemChanges(api.requests)).toEqual([
      [
        "POST",
        "/api/v1/orders/1/items",
        { productCode: "P00002", meters: 350 },
      ],
    ]);
    expect(
      within(itemRows()[0] as HTMLElement).getByRole("textbox"),
    ).toHaveValue("4");
  });

  it.each(["0", "2,5", "-1"])(
    "does not send the quantity %s",
    async (typed) => {
      const { api } = renderOrder();
      await findOrder();
      const user = await search("tomada");
      const result = await findResult("P00047");

      const quantity = within(result).getByRole("textbox", {
        name: "Quantidade de Tomada 2P+T 10A branca",
      });
      await user.clear(quantity);
      await user.type(quantity, typed);
      await user.click(
        within(result).getByRole("button", { name: "Adicionar" }),
      );

      expect(
        within(result).getByText("Use número inteiro maior que zero."),
      ).toBeInTheDocument();
      expect(itemChanges(api.requests)).toEqual([]);
    },
  );

  it("shows a refusal from the API as an alert", async () => {
    renderOrder("VENDEDOR", ORDER_PATH, {
      lines: [{ productCode: "P00047", quantity: 9_999 }],
    });
    await findOrder();
    const user = await search("tomada");
    const result = await findResult("P00047");

    await user.click(within(result).getByRole("button", { name: "Adicionar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A quantidade de um item vai de 1 a 9.999.",
    );
    expect(
      within(itemRows()[0] as HTMLElement).getByRole("textbox"),
    ).toHaveValue("9999");
  });

  it("says when the order has 50 items and still sums a product already in it", async () => {
    const catalog = fiftyProducts();
    renderOrder("VENDEDOR", ORDER_PATH, {
      catalog,
      lines: catalog
        .slice(0, 50)
        .map((p) => ({ productCode: p.code, quantity: 1 })),
    });
    await findOrder();

    expect(
      screen.getByText("O pedido já tem 50 itens, o máximo permitido."),
    ).toBeInTheDocument();
    const user = await search("peça de teste 0");
    const result = await findResult("P20000");
    await user.click(within(result).getByRole("button", { name: "Adicionar" }));

    await waitFor(() =>
      expect(
        within(itemRows()[0] as HTMLElement).getByRole("textbox"),
      ).toHaveValue("2"),
    );
  });
});

describe("order items", () => {
  const LINES = [
    { productCode: "P00002", quantity: 4 },
    { productCode: "P00047", quantity: 15 },
  ];

  it("lists the items with unit, price, quantity, and subtotal", async () => {
    renderOrder("VENDEDOR", ORDER_PATH, { lines: LINES });
    await findOrder();

    const [cable, socket] = itemRows() as [HTMLElement, HTMLElement];
    expect(within(cable).getByText("P00002")).toBeInTheDocument();
    expect(within(cable).getByText("RL")).toBeInTheDocument();
    expect(within(cable).getByText("R$ 299,00")).toBeInTheDocument();
    expect(within(cable).getByText("R$ 1.196,00")).toBeInTheDocument();
    expect(within(socket).getByText("R$ 193,50")).toBeInTheDocument();
  });

  it("saves a changed quantity on Enter", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder("VENDEDOR", ORDER_PATH, { lines: LINES });
    await findOrder();

    const quantity = screen.getByRole("textbox", {
      name: "Quantidade de Tomada 2P+T 10A branca no pedido",
    });
    await user.clear(quantity);
    await user.type(quantity, "12{Enter}");

    expect(await screen.findByText("R$ 154,80")).toBeInTheDocument();
    expect(itemChanges(api.requests)).toEqual([
      ["PATCH", "/api/v1/orders/1/items/P00047", { quantity: 12 }],
    ]);
  });

  it("does not save an invalid quantity", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder("VENDEDOR", ORDER_PATH, { lines: LINES });
    await findOrder();

    const quantity = screen.getByRole("textbox", {
      name: "Quantidade de Tomada 2P+T 10A branca no pedido",
    });
    await user.clear(quantity);
    await user.type(quantity, "0");
    await user.tab();

    expect(
      screen.getByText("Use número inteiro maior que zero."),
    ).toBeInTheDocument();
    expect(itemChanges(api.requests)).toEqual([]);
  });

  it("removes an item", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder("VENDEDOR", ORDER_PATH, { lines: LINES });
    await findOrder();

    await user.click(
      screen.getByRole("button", { name: "Remover Cabo flexível 2,5mm² 750V" }),
    );

    await waitFor(() => expect(itemRows()).toHaveLength(1));
    expect(itemChanges(api.requests)).toEqual([
      ["DELETE", "/api/v1/orders/1/items/P00002", undefined],
    ]);
  });

  it("marks a product that is no longer active", async () => {
    renderOrder("VENDEDOR", ORDER_PATH, {
      lines: [{ productCode: "P00099", quantity: 1 }],
      catalog: [
        {
          code: "P00099",
          description: "Disjuntor antigo 10A",
          unit: "UN",
          listPriceCents: 2_000,
          metersPerRoll: null,
          active: false,
        },
      ],
    });
    await findOrder();

    expect(
      within(itemRows()[0] as HTMLElement).getByText("Inativo no ERP"),
    ).toBeInTheDocument();
  });
});

describe("live total and credit", () => {
  it("shows the total, the available credit, and the available after the order", async () => {
    renderOrder("VENDEDOR", ORDER_PATH, {
      lines: [
        { productCode: "P00002", quantity: 4 },
        { productCode: "P00047", quantity: 15 },
      ],
    });
    await findOrder();

    const summary = screen.getByRole("region", { name: "Resumo do pedido" });
    expect(within(summary).getByText("R$ 1.389,50")).toBeInTheDocument();
    expect(within(summary).getByText("R$ 222.575,68")).toBeInTheDocument();
    expect(within(summary).getByText("R$ 221.186,18")).toBeInTheDocument();
    expect(
      within(summary).getByText("Total e limite recalculados a cada mudança."),
    ).toBeInTheDocument();
    expect(
      within(summary).queryByText(/Passa do limite/),
    ).not.toBeInTheDocument();
  });

  it("shows how much an order above the credit passes it", async () => {
    renderOrder("VENDEDOR", ORDER_PATH, {
      availableCents: 500_000,
      lines: [{ productCode: "P00002", quantity: 20 }],
    });
    await findOrder();

    const summary = screen.getByRole("region", { name: "Resumo do pedido" });
    expect(within(summary).getByText("-R$ 980,00")).toBeInTheDocument();
    expect(
      within(summary).getByText("Passa do limite em R$ 980,00."),
    ).toBeInTheDocument();
  });

  it("recalculates after a change", async () => {
    renderOrder();
    await findOrder();
    const user = await search("tomada");
    const result = await findResult("P00047");

    await user.click(within(result).getByRole("button", { name: "Adicionar" }));

    const summary = screen.getByRole("region", { name: "Resumo do pedido" });
    expect(await within(summary).findByText("R$ 12,90")).toBeInTheDocument();
    expect(within(summary).getByText("R$ 222.562,78")).toBeInTheDocument();
  });
});

describe("saved automatically", () => {
  it("shows the saving state and then the new time of the last save", async () => {
    const user = userEvent.setup();
    renderOrder("VENDEDOR", ORDER_PATH, {
      lines: [{ productCode: "P00047", quantity: 1 }],
      changeDelayMs: 200,
    });
    await findOrder();

    const quantity = screen.getByRole("textbox", {
      name: "Quantidade de Tomada 2P+T 10A branca no pedido",
    });
    await user.clear(quantity);
    await user.type(quantity, "2{Enter}");

    expect(await screen.findByText("Salvando...")).toBeInTheDocument();
    expect(
      await screen.findByText("Rascunho #1 salvo automaticamente às 10:20"),
    ).toBeInTheDocument();
  });

  it("leaves to the customer profile and shows the same draft when opened again", async () => {
    const user = userEvent.setup();
    const { router } = renderOrder("VENDEDOR", ORDER_PATH, {
      lines: [{ productCode: "P00047", quantity: 3 }],
    });
    await findOrder();

    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/clientes/C0004"),
    );
    await router.navigate(ORDER_PATH);

    await findOrder();
    expect(
      within(itemRows()[0] as HTMLElement).getByRole("textbox"),
    ).toHaveValue("3");
  });
});

describe("rolls and meters told apart", () => {
  it("writes the unit inside the field of each result", async () => {
    renderOrder();
    await findOrder();
    const user = await search("cabo");
    const cable = await findResult("P00002");

    expect(within(cable).getByText("rolos")).toBeInTheDocument();
    await user.clear(searchField());
    await user.type(searchField(), "tomada");
    const socket = await findResult("P00047");
    expect(within(socket).getByText("un")).toBeInTheDocument();
  });

  it("switches the field to meters with the meters of one roll, highlighted, and back to 1 roll", async () => {
    renderOrder();
    await findOrder();
    const user = await search("cabo");
    const result = await findResult("P00002");

    await user.click(within(result).getByRole("radio", { name: "Metros" }));
    const meters = within(result).getByRole("textbox", {
      name: "Metros de Cabo flexível 2,5mm² 750V",
    });
    expect(meters).toHaveValue("100");
    expect(within(result).getByText("m")).toBeInTheDocument();
    expect(meters.className).toMatch(/warning/);

    await user.click(within(result).getByRole("radio", { name: "Rolos" }));
    const rolls = within(result).getByRole("textbox", {
      name: "Quantidade de Cabo flexível 2,5mm² 750V",
    });
    expect(rolls).toHaveValue("1");
    expect(rolls.className).not.toMatch(/warning/);
  });

  it("fills the meters of one roll of each product", async () => {
    renderOrder();
    await findOrder();
    const user = await search("fita");
    const result = await findResult("P00030");

    await user.click(within(result).getByRole("radio", { name: "Metros" }));

    expect(
      within(result).getByRole("textbox", {
        name: "Metros de Fita LED 5m 12V",
      }),
    ).toHaveValue("5");
  });

  it.each([
    { typed: "350", preview: "= 4 rolos (400 m)" },
    { typed: "30", preview: "= 1 rolo (100 m)" },
  ])(
    "previews $typed m as $preview before sending",
    async ({ typed, preview }) => {
      const { api } = renderOrder();
      await findOrder();
      const user = await search("cabo");
      const result = await findResult("P00002");

      await user.click(within(result).getByRole("radio", { name: "Metros" }));
      const meters = within(result).getByRole("textbox", {
        name: "Metros de Cabo flexível 2,5mm² 750V",
      });
      await user.clear(meters);
      await user.type(meters, typed);

      expect(meters).toHaveAccessibleDescription(preview);
      expect(itemChanges(api.requests)).toEqual([]);
    },
  );

  it("shows no preview in rolls", async () => {
    renderOrder();
    await findOrder();
    await search("cabo");
    const result = await findResult("P00002");

    expect(within(result).queryByText(/^= /)).not.toBeInTheDocument();
  });

  it("shows the conversion notice in the warning tone", async () => {
    renderOrder();
    await findOrder();
    const user = await search("cabo");
    const result = await findResult("P00002");

    await user.click(within(result).getByRole("radio", { name: "Metros" }));
    const meters = within(result).getByRole("textbox", {
      name: "Metros de Cabo flexível 2,5mm² 750V",
    });
    await user.clear(meters);
    await user.type(meters, "350");
    await user.click(within(result).getByRole("button", { name: "Adicionar" }));

    const notice = await screen.findByRole("status", {
      name: "Conversão para rolos",
    });
    expect(notice.className).toMatch(/warning/);
  });

  it("writes the unit inside the quantity fields of the items table", async () => {
    renderOrder("VENDEDOR", ORDER_PATH, {
      lines: [
        { productCode: "P00002", quantity: 4 },
        { productCode: "P00047", quantity: 15 },
      ],
    });
    await findOrder();

    const [cable, socket] = itemRows() as [HTMLElement, HTMLElement];
    expect(within(cable).getByText("rolos")).toBeInTheDocument();
    expect(within(socket).getByText("un")).toBeInTheDocument();
  });
});

describe("keeping the focus and the saved values while saving", () => {
  const LINES = [
    { productCode: "P00002", quantity: 4 },
    { productCode: "P00047", quantity: 15 },
  ];

  function socketQuantity() {
    return screen.getByRole("textbox", {
      name: "Quantidade de Tomada 2P+T 10A branca no pedido",
    });
  }

  function quantityChanges(
    requests: { method: string; path: string; body: unknown }[],
  ) {
    return itemChanges(requests).filter(([method]) => method === "PATCH");
  }

  it("keeps the focus on a quantity field after its new quantity is saved", async () => {
    const user = userEvent.setup();
    renderOrder("VENDEDOR", ORDER_PATH, { lines: LINES });
    await findOrder();

    await user.clear(socketQuantity());
    await user.type(socketQuantity(), "12{Enter}");

    expect(await screen.findByText("R$ 154,80")).toBeInTheDocument();
    expect(socketQuantity()).toHaveFocus();
  });

  it("keeps Adicionar focused and unavailable while saving, and sends once", async () => {
    const { api } = renderOrder("VENDEDOR", ORDER_PATH, { changeDelayMs: 200 });
    await findOrder();
    const user = await search("tomada");
    const result = await findResult("P00047");
    const add = within(result).getByRole("button", { name: "Adicionar" });

    await user.click(add);
    await screen.findByText("Salvando...");

    expect(add).not.toBeDisabled();
    expect(add).toHaveAttribute("aria-disabled", "true");
    expect(add).toHaveFocus();
    await user.click(add);
    await waitFor(() => expect(itemRows()).toHaveLength(1));
    expect(itemChanges(api.requests)).toEqual([
      [
        "POST",
        "/api/v1/orders/1/items",
        { productCode: "P00047", quantity: 1 },
      ],
    ]);
  });

  it("puts the quantity back when saving fails and sends it again", async () => {
    const user = userEvent.setup();
    const { api } = renderOrder("VENDEDOR", ORDER_PATH, {
      lines: LINES,
      quantityChangeFailures: 1,
    });
    await findOrder();

    await user.clear(socketQuantity());
    await user.type(socketQuantity(), "12{Enter}");

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(socketQuantity()).toHaveValue("15");

    await user.clear(socketQuantity());
    await user.type(socketQuantity(), "12{Enter}");

    expect(await screen.findByText("R$ 154,80")).toBeInTheDocument();
    expect(quantityChanges(api.requests)).toEqual([
      ["PATCH", "/api/v1/orders/1/items/P00047", { quantity: 12 }],
      ["PATCH", "/api/v1/orders/1/items/P00047", { quantity: 12 }],
    ]);
  });

  it("leaves only after the quantity being saved is saved", async () => {
    const user = userEvent.setup();
    const { api, router } = renderOrder("VENDEDOR", ORDER_PATH, {
      lines: LINES,
      changeDelayMs: 100,
    });
    await findOrder();

    await user.clear(socketQuantity());
    await user.type(socketQuantity(), "12");
    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/clientes/C0004"),
    );
    expect(quantityChanges(api.requests)).toEqual([
      ["PATCH", "/api/v1/orders/1/items/P00047", { quantity: 12 }],
    ]);
  });

  it("stays on the screen when the quantity being saved on leaving fails", async () => {
    const user = userEvent.setup();
    const { router } = renderOrder("VENDEDOR", ORDER_PATH, {
      lines: LINES,
      changeDelayMs: 100,
      quantityChangeFailures: 1,
    });
    await findOrder();

    await user.clear(socketQuantity());
    await user.type(socketQuantity(), "12");
    await user.click(
      screen.getByRole("button", { name: "Salvar rascunho e sair" }),
    );

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/pedidos/novo");
    expect(socketQuantity()).toHaveValue("15");
  });
});
