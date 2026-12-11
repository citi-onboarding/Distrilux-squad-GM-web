import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";

import { API_BASE_URL } from "./testing/portal-fixtures";
import {
  ORDER_PATH,
  renderOrderScreen as renderOrder,
} from "./testing/render-order-screen";

const HEADING = "Novo pedido · Distribuidora Casa Forte EIRELI";

// Fictional catalog with categories; the inactive one must never show.
const CATALOG = [
  product("P00001", "Cabo flexível 1,5mm² 750V", "Cabos", 18_900, "RL", 100),
  product("P00002", "Cabo flexível 2,5mm² 750V", "Cabos", 29_900, "RL", 100),
  product("P00003", "Cabo PP 3x4mm²", "Cabos", 45_000),
  product("P00030", "Fita LED 5m 12V", "Iluminação", 7_900, "RL", 5),
  product("P00047", "Tomada 2P+T 10A branca", "Tomadas e interruptores", 1_290),
  product("P00050", "Interruptor paralelo", "Tomadas e interruptores", 1_550),
  {
    ...product("P00099", "Disjuntor antigo", "Disjuntores", 2_000),
    active: false,
  },
];

function product(
  code: string,
  description: string,
  category: string,
  listPriceCents: number,
  unit = "UN",
  metersPerRoll: number | null = null,
) {
  return {
    code,
    description,
    category,
    unit,
    listPriceCents,
    metersPerRoll,
    active: true,
  };
}

async function openCatalog(options = {}) {
  const user = userEvent.setup();
  const rendered = renderOrder("VENDEDOR", ORDER_PATH, {
    catalog: CATALOG,
    ...options,
  });
  await screen.findByRole("heading", { level: 1, name: HEADING });
  await user.click(screen.getByRole("button", { name: "Ver catálogo" }));
  return { user, ...rendered };
}

function catalogCodes() {
  const list = screen.getByRole("list", { name: "Produtos do catálogo" });
  return within(list)
    .getAllByRole("listitem")
    .map((item) => item.querySelector(".font-mono")?.textContent);
}

async function findCatalogItem(code: string): Promise<HTMLElement> {
  let item: HTMLElement | undefined;
  await waitFor(() => {
    const list = screen.getByRole("list", { name: "Produtos do catálogo" });
    item = within(list)
      .getAllByRole("listitem")
      .find((li) => within(li).queryByText(code) !== null);
    expect(item).toBeDefined();
  });
  return item as HTMLElement;
}

function categoryButton(name: string) {
  return within(screen.getByRole("group", { name: "Categorias" })).getByRole(
    "button",
    { name },
  );
}

function productRequests(
  requests: { path: string; search: URLSearchParams }[],
) {
  return requests.filter((r) => r.path === "/api/v1/products");
}

describe("product catalog on the order screen", () => {
  it("opens without typing, with the categories and their counts", async () => {
    const { api } = await openCatalog();

    const item = await findCatalogItem("P00002");
    expect(
      within(item).getByText("Cabo flexível 2,5mm² 750V"),
    ).toBeInTheDocument();
    expect(within(item).getByText("RL")).toBeInTheDocument();
    expect(within(item).getByText("R$ 299,00")).toBeInTheDocument();
    expect(catalogCodes()).toHaveLength(6);
    expect(
      within(screen.getByRole("group", { name: "Categorias" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual([
      "Todas (6)",
      "Cabos (3)",
      "Iluminação (1)",
      "Tomadas e interruptores (2)",
    ]);
    expect(categoryButton("Todas (6)")).toHaveAttribute("aria-pressed", "true");
    expect(categoryButton("Cabos (3)")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(
      screen.getByRole("button", { name: "Fechar catálogo" }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(
      api.requests.some((r) => r.path === "/api/v1/products/categories"),
    ).toBe(true);
    const first = productRequests(api.requests)[0];
    expect(first?.search.get("page")).toBe("1");
    expect(first?.search.get("q") ?? "").toBe("");
    expect(first?.search.get("category") ?? "").toBe("");
    expect(
      screen.queryByRole("list", { name: "Produtos encontrados" }),
    ).not.toBeInTheDocument();
  });

  it("lists one category when its button is pressed", async () => {
    const { user, api } = await openCatalog();
    await findCatalogItem("P00047");

    await user.click(categoryButton("Cabos (3)"));

    await waitFor(() =>
      expect(catalogCodes()).toEqual(["P00001", "P00002", "P00003"]),
    );
    expect(categoryButton("Cabos (3)")).toHaveAttribute("aria-pressed", "true");
    expect(categoryButton("Todas (6)")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(productRequests(api.requests).at(-1)?.search.get("category")).toBe(
      "Cabos",
    );
  });

  it("filters by category and search together, once after the pause", async () => {
    const { user, api } = await openCatalog();
    await findCatalogItem("P00001");
    await user.click(categoryButton("Cabos (3)"));
    await waitFor(() => expect(catalogCodes()).toHaveLength(3));

    await user.type(
      screen.getByRole("searchbox", { name: "Buscar produto" }),
      "2,5",
    );

    await waitFor(() => expect(catalogCodes()).toEqual(["P00002"]));
    // The catalog takes the search: no plain results under it.
    expect(screen.queryByText("Buscando produtos...")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Produtos encontrados" }),
    ).not.toBeInTheDocument();
    const searched = productRequests(api.requests).filter(
      (r) => r.search.get("q") === "2,5",
    );
    expect(searched).toHaveLength(1);
    expect(searched[0]?.search.get("category")).toBe("Cabos");
    expect(searched[0]?.search.get("page")).toBe("1");
  });

  it("pages 20 at a time and goes back to page 1 when the category changes", async () => {
    const many = Array.from({ length: 45 }, (_, index) =>
      product(
        `P3${String(index).padStart(4, "0")}`,
        `Peça de catálogo ${String(index).padStart(2, "0")}`,
        "Peças",
        100,
      ),
    );
    const { user, api } = await openCatalog({ catalog: many });

    expect(await screen.findByText("Página 1 de 3")).toBeInTheDocument();
    // Pages replace the "refine" note of the plain search.
    expect(screen.queryByText(/Refine a busca/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Próxima" }));
    await screen.findByText("Página 2 de 3");
    await user.click(screen.getByRole("button", { name: "Próxima" }));

    expect(await screen.findByText("Página 3 de 3")).toBeInTheDocument();
    await waitFor(() => expect(catalogCodes()).toHaveLength(5));
    expect(productRequests(api.requests).at(-1)?.search.get("page")).toBe("3");

    await user.click(categoryButton("Peças (45)"));

    expect(await screen.findByText("Página 1 de 3")).toBeInTheDocument();
    const last = productRequests(api.requests).at(-1);
    expect(last?.search.get("page")).toBe("1");
    expect(last?.search.get("category")).toBe("Peças");
  });

  it("adds meters from the catalog with the same roll rule as the search", async () => {
    const { user, api } = await openCatalog();
    const item = await findCatalogItem("P00002");

    await user.click(within(item).getByRole("radio", { name: "Metros" }));
    const quantity = within(item).getByRole("textbox", {
      name: "Metros de Cabo flexível 2,5mm² 750V",
    });
    await user.clear(quantity);
    await user.type(quantity, "350");
    await user.click(within(item).getByRole("button", { name: "Adicionar" }));

    expect(
      await screen.findByText("350 m viram 4 rolos (400 m). Avise o cliente."),
    ).toBeInTheDocument();
    expect(
      api.requests
        .filter((r) => r.path === "/api/v1/orders/1/items")
        .map((r) => r.body),
    ).toEqual([{ productCode: "P00002", meters: 350 }]);
  });

  it("sums a product already in the order on its line", async () => {
    const { user } = await openCatalog({
      lines: [{ productCode: "P00047", quantity: 2 }],
    });
    const item = await findCatalogItem("P00047");

    await user.click(within(item).getByRole("button", { name: "Adicionar" }));

    const table = screen.getByRole("table", { name: "Itens do pedido" });
    await waitFor(() =>
      expect(
        within(within(table).getAllByRole("row")[1] as HTMLElement).getByRole(
          "textbox",
        ),
      ).toHaveValue("3"),
    );
  });

  it("closes back to the plain search", async () => {
    const { user } = await openCatalog();
    await findCatalogItem("P00001");

    await user.click(screen.getByRole("button", { name: "Fechar catálogo" }));

    expect(
      screen.queryByRole("list", { name: "Produtos do catálogo" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver catálogo" }),
    ).toHaveAttribute("aria-expanded", "false");
    await user.type(
      screen.getByRole("searchbox", { name: "Buscar produto" }),
      "tomada",
    );
    expect(
      await screen.findByRole("list", { name: "Produtos encontrados" }),
    ).toBeInTheDocument();
  });

  it("says when nothing is found in the catalog", async () => {
    const { user } = await openCatalog();
    await findCatalogItem("P00001");

    await user.type(
      screen.getByRole("searchbox", { name: "Buscar produto" }),
      "zzz",
    );

    expect(
      await screen.findByText("Nenhum produto encontrado."),
    ).toBeInTheDocument();
  });

  it("offers to try again when the catalog fails", async () => {
    const user = userEvent.setup();
    renderOrder("VENDEDOR", ORDER_PATH, { catalog: CATALOG });
    await screen.findByRole("heading", { level: 1, name: HEADING });
    // Registered after the fake API, so it answers first.
    let fail = true;
    server.use(
      http.get(`${API_BASE_URL}/api/v1/products/categories`, () =>
        fail
          ? HttpResponse.json({ title: "Error" }, { status: 500 })
          : HttpResponse.json({
              categories: [{ name: "Cabos", products: 3 }],
            }),
      ),
    );
    await user.click(screen.getByRole("button", { name: "Ver catálogo" }));

    expect(
      await screen.findByText("Não foi possível carregar o catálogo."),
    ).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await findCatalogItem("P00002")).toBeInTheDocument();
    expect(categoryButton("Cabos (3)")).toBeInTheDocument();
  });
});
