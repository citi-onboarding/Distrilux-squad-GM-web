import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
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
import { ACTIVE_PROFILE, customerListBody } from "./testing/customer-fixtures";
import {
  API_BASE_URL,
  freshSyncStatusHandler,
  TEST_USERS,
} from "./testing/portal-fixtures";

type ListAnswer = (url: URL) => Response | Promise<Response>;

function renderSearch(
  role: UserRole,
  path: string,
  answer: ListAnswer = () => HttpResponse.json(customerListBody()),
) {
  const requests: URL[] = [];
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    freshSyncStatusHandler(),
    http.get(`${API_BASE_URL}/api/v1/customers`, ({ request }) => {
      const url = new URL(request.url);
      requests.push(url);
      return answer(url);
    }),
    http.get(`${API_BASE_URL}/api/v1/customers/:code`, () =>
      HttpResponse.json(ACTIVE_PROFILE),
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
  return { router, requests };
}

async function findResults() {
  return screen.findByRole("list", { name: "Clientes encontrados" });
}

function searchField() {
  return screen.getByRole("searchbox", { name: /buscar clientes/i });
}

describe("customer search", () => {
  it("shows the seller only their portfolio as cards, with the CNPJ and no seller name", async () => {
    renderSearch("VENDEDOR", "/clientes");

    const table = await findResults();

    expect(
      screen.getByRole("heading", { level: 1, name: "Clientes" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Mostrando só a sua carteira."),
    ).toBeInTheDocument();
    expect(searchField()).toHaveAttribute(
      "placeholder",
      "Buscar por nome, código ou CNPJ (com ou sem pontuação)",
    );
    const firstRow = within(table).getByRole("link", {
      name: /Atacado Boa Vista Ltda.*C0001/,
    });
    expect(firstRow).toHaveAttribute("href", "/clientes/C0001");
    expect(within(firstRow).queryByText("Patrícia Lins")).toBeNull();
    expect(
      within(firstRow).getByText("Atacado Boa Vista Ltda"),
    ).toBeInTheDocument();
    expect(
      within(firstRow).getByText("12.345.678/0001-90"),
    ).toBeInTheDocument();
    expect(within(firstRow).getByText("Recife/PE")).toBeInTheDocument();
    expect(within(firstRow).getByText("Ativo")).toBeInTheDocument();
    expect(within(firstRow).getByText("R$ 34.300,00")).toBeInTheDocument();
    expect(screen.getByText("2 clientes")).toBeInTheDocument();
  });

  it.each(["GERENTE", "FINANCEIRO"] as const)(
    "shows %s every portfolio with the seller name on each card",
    async (role) => {
      renderSearch(role, "/clientes");

      const table = await findResults();

      expect(
        screen.getByText("Clientes de todas as carteiras."),
      ).toBeInTheDocument();
      expect(within(table).getAllByText("Patrícia Lins").length).toBe(2);
      expect(within(table).queryByText("12.345.678/0001-90")).toBeNull();
    },
  );

  it("shows a dash when the API has no available credit", async () => {
    renderSearch("VENDEDOR", "/clientes");

    const table = await findResults();
    const blockedRow = within(table).getByRole("link", { name: /C0003/ });

    expect(within(blockedRow).getByText("Bloqueado")).toBeInTheDocument();
    expect(within(blockedRow).getByText("—")).toBeInTheDocument();
  });

  it("searches on Enter, not while typing, and keeps the search in the address", async () => {
    const user = userEvent.setup();
    const { router, requests } = renderSearch("VENDEDOR", "/clientes");
    await findResults();

    await user.type(searchField(), "12.345.678/0001-90");
    expect(requests).toHaveLength(1);

    await user.keyboard("{Enter}");

    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1]?.searchParams.get("q")).toBe("12.345.678/0001-90");
    expect(requests[1]?.searchParams.get("page")).toBe("1");
    expect(new URLSearchParams(router.state.location.search).get("busca")).toBe(
      "12.345.678/0001-90",
    );
  });

  it("searches with the Buscar button", async () => {
    const user = userEvent.setup();
    const { requests } = renderSearch("GERENTE", "/clientes");
    await findResults();

    await user.type(searchField(), "atacado");
    await user.click(screen.getByRole("button", { name: "Buscar" }));

    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get("q")).toBe("atacado"),
    );
  });

  it("keeps at most 100 typed characters, the API limit", async () => {
    const user = userEvent.setup();
    const { requests } = renderSearch("VENDEDOR", "/clientes");
    await findResults();

    await user.type(searchField(), `${"a".repeat(120)}{Enter}`);

    expect(searchField()).toHaveValue("a".repeat(100));
    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get("q")).toBe("a".repeat(100)),
    );
  });

  it("cuts a longer search from the address to 100 characters", async () => {
    const { requests } = renderSearch(
      "VENDEDOR",
      `/clientes?busca=${"b".repeat(120)}`,
    );
    await findResults();

    expect(searchField()).toHaveValue("b".repeat(100));
    expect(requests[0]?.searchParams.get("q")).toBe("b".repeat(100));
  });

  it("restores the search and the page from the address", async () => {
    const { requests } = renderSearch(
      "VENDEDOR",
      "/clientes?busca=atacado&pagina=2",
      () => HttpResponse.json(customerListBody({ total: 120, page: 2 })),
    );
    await findResults();

    expect(searchField()).toHaveValue("atacado");
    expect(requests[0]?.searchParams.get("q")).toBe("atacado");
    expect(requests[0]?.searchParams.get("page")).toBe("2");
  });

  it("moves to the next page and back", async () => {
    const user = userEvent.setup();
    const { router, requests } = renderSearch("VENDEDOR", "/clientes", (url) =>
      HttpResponse.json(
        customerListBody({
          total: 120,
          page: Number(url.searchParams.get("page")),
        }),
      ),
    );
    await findResults();

    expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();
    expect(screen.getByText("120 clientes")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Próxima" }));

    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get("page")).toBe("2"),
    );
    expect(
      new URLSearchParams(router.state.location.search).get("pagina"),
    ).toBe("2");
    expect(
      await screen.findByRole("button", { name: "Anterior" }),
    ).toBeEnabled();
  });

  it("disables Próxima on the last page", async () => {
    renderSearch("VENDEDOR", "/clientes?pagina=3", () =>
      HttpResponse.json(customerListBody({ total: 120, page: 3 })),
    );
    await findResults();

    expect(screen.getByRole("button", { name: "Próxima" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Anterior" })).toBeEnabled();
  });

  it("says when a search finds nothing", async () => {
    renderSearch("VENDEDOR", "/clientes?busca=zzz", () =>
      HttpResponse.json(customerListBody({ customers: [] })),
    );

    expect(
      await screen.findByText("Nenhum cliente encontrado na sua busca."),
    ).toBeInTheDocument();
  });

  it("says when there is no customer without a search", async () => {
    renderSearch("VENDEDOR", "/clientes", () =>
      HttpResponse.json(customerListBody({ customers: [] })),
    );

    expect(
      await screen.findByText("Nenhum cliente encontrado."),
    ).toBeInTheDocument();
  });

  it("shows a loading state while the search runs", async () => {
    renderSearch("VENDEDOR", "/clientes", async () => {
      await delay(200);
      return HttpResponse.json(customerListBody());
    });

    expect(
      await screen.findByText("Carregando clientes..."),
    ).toBeInTheDocument();
    await findResults();
  });

  it("offers a retry when the search fails", async () => {
    const user = userEvent.setup();
    let calls = 0;
    renderSearch("VENDEDOR", "/clientes", () => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json({ status: 500 }, { status: 500 })
        : HttpResponse.json(customerListBody());
    });

    expect(
      await screen.findByText("Não foi possível carregar os clientes."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    await findResults();
    expect(calls).toBe(2);
  });

  it("opens the profile in a sheet over the list, keeping the address", async () => {
    const user = userEvent.setup();
    const { router } = renderSearch("VENDEDOR", "/clientes?busca=atacado");
    const list = await findResults();

    await user.click(within(list).getByRole("link", { name: /C0001/ }));

    const sheet = await screen.findByRole("dialog", {
      name: ACTIVE_PROFILE.legalName,
    });
    expect(router.state.location.pathname).toBe("/clientes/C0001");
    expect(
      await within(sheet).findByRole("heading", {
        name: ACTIVE_PROFILE.legalName,
      }),
    ).toBeInTheDocument();
    // The list stays behind the sheet.
    expect(
      screen.getByRole("list", { name: "Clientes encontrados", hidden: true }),
    ).toBeInTheDocument();
  });

  it.each([
    ["the close button", "button"],
    ["Escape", "escape"],
    ["browser back", "back"],
  ] as const)(
    "closes the sheet with %s, back to the same search with focus on the card",
    async (_name, how) => {
      const user = userEvent.setup();
      const { router } = renderSearch("VENDEDOR", "/clientes?busca=atacado");
      const list = await findResults();
      await user.click(within(list).getByRole("link", { name: /C0001/ }));
      const sheet = await screen.findByRole("dialog", {
        name: ACTIVE_PROFILE.legalName,
      });

      if (how === "button") {
        await user.click(
          within(sheet).getByRole("button", { name: "Fechar ficha" }),
        );
      } else if (how === "escape") {
        await user.keyboard("{Escape}");
      } else {
        await router.navigate(-1);
      }

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(router.state.location.pathname).toBe("/clientes");
      expect(router.state.location.search).toBe("?busca=atacado");
      expect(searchField()).toHaveValue("atacado");
      await waitFor(() =>
        expect(
          screen.getByRole("link", { name: /Atacado Boa Vista Ltda.*C0001/ }),
        ).toHaveFocus(),
      );
    },
  );

  it("closes the sheet when the backdrop is clicked", async () => {
    const user = userEvent.setup();
    const { router } = renderSearch("VENDEDOR", "/clientes?busca=atacado");
    const list = await findResults();
    await user.click(within(list).getByRole("link", { name: /C0001/ }));
    await screen.findByRole("dialog", { name: ACTIVE_PROFILE.legalName });

    await user.click(document.querySelector("[data-sheet-backdrop]")!);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/clientes"),
    );
  });

  it("closes only the call dialog, not the sheet, on Escape", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${API_BASE_URL}/api/v1/customers/:code/calls`, () =>
        HttpResponse.json({ calls: [] }),
      ),
      http.get(`${API_BASE_URL}/api/v1/customers/:code/risk`, () =>
        HttpResponse.json({ risk: null, calculatedAt: null }),
      ),
    );
    const { router } = renderSearch("VENDEDOR", "/clientes?busca=atacado");
    const list = await findResults();
    await user.click(within(list).getByRole("link", { name: /C0001/ }));
    const sheet = await screen.findByRole("dialog", {
      name: ACTIVE_PROFILE.legalName,
    });
    await user.click(
      await within(sheet).findByRole("button", { name: "Registrar ligação" }),
    );
    expect(screen.getAllByRole("dialog")).toHaveLength(2);

    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(1));
    expect(router.state.location.pathname).toBe("/clientes/C0001");
  });

  it("does not move focus later after a card is opened in a new tab", async () => {
    const user = userEvent.setup();
    renderSearch("VENDEDOR", "/clientes?busca=atacado");
    const list = await findResults();
    const card = within(list).getByRole("link", { name: /C0001/ });
    // A Ctrl+click opens a new tab; this tab stays on the list.
    card.addEventListener("click", (event) => event.preventDefault());

    await user.keyboard("{Control>}");
    await user.click(card);
    await user.keyboard("{/Control}");
    await user.clear(searchField());
    await user.type(searchField(), "boa{Enter}");
    await screen.findByRole("link", { name: /C0001/ });
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(
      screen.getByRole("link", { name: /Atacado Boa Vista Ltda.*C0001/ }),
    ).not.toHaveFocus();
  });

  it("shows the full profile page, without the list, on a direct link", async () => {
    renderSearch("VENDEDOR", "/clientes/C0001");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: ACTIVE_PROFILE.legalName,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("list", {
        name: "Clientes encontrados",
        hidden: true,
      }),
    ).not.toBeInTheDocument();
  });
});
