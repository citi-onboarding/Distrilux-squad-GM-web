import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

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

/** Sprint plan, screen 5: R$ 51.351,20 against R$ 50.299,52 available. */
const JUAZEIRO = {
  id: 1034,
  customer: { code: "C0003", legalName: "Elétrica Juazeiro Ltda" },
  sellerName: "Patrícia Lins",
  forwardedAt: "2026-12-11T13:00:00.000Z",
  justification: "Cliente antigo, paga em dia",
  totalCents: 5_135_120,
  availableCents: 5_029_952,
  exceedsByCents: 105_168,
};
const SUAPE = {
  id: 1040,
  customer: { code: "C0001", legalName: "Elétrica Suape S.A." },
  sellerName: "Juliana Freitas",
  // 23:30 in Recife, already the next day in UTC.
  forwardedAt: "2026-12-12T02:30:00.000Z",
  justification: "Obra grande no porto",
  totalCents: 200_000,
  availableCents: 150_000,
  exceedsByCents: 50_000,
};

type Answer = () => Response | Promise<Response>;

function renderQueue(
  queue: Answer = () => HttpResponse.json({ orders: [JUAZEIRO, SUAPE] }),
) {
  let readings = 0;
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS.FINANCEIRO }),
    ),
    freshSyncStatusHandler(),
    http.get(`${API_BASE_URL}/api/v1/finance-queue`, () => {
      readings += 1;
      return queue();
    }),
    http.get(`${API_BASE_URL}/api/v1/orders/:id`, () =>
      HttpResponse.json({
        id: 1034,
        status: "AGUARDANDO_FINANCEIRO",
        customer: JUAZEIRO.customer,
        items: [],
        itemCount: 0,
        maxItems: 50,
        totalCents: JUAZEIRO.totalCents,
        credit: {
          availableCents: 5_029_952,
          availableAfterCents: -105_168,
          exceedsByCents: 105_168,
          canOrder: true,
          orderBlock: null,
        },
        savedAt: "2026-12-11T12:55:00.000Z",
        conversion: null,
        erpNumber: null,
        message: `Justificativa: ${JUAZEIRO.justification}`,
        creditCheck: {
          limitCents: 5_300_000,
          openCents: 270_048,
          overdueCents: 0,
          availableCents: 5_029_952,
          totalCents: 5_135_120,
          exceedsByCents: 105_168,
        },
        justification: JUAZEIRO.justification,
        refusalReason: null,
      }),
    ),
    http.get(`${API_BASE_URL}/api/v1/orders/:id/history`, () =>
      HttpResponse.json({ history: [] }),
    ),
  );
  const router = createMemoryRouter(routes, { initialEntries: ["/fila"] });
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
  return { router, readings: () => readings };
}

async function findQueue() {
  return screen.findByRole("heading", { level: 1, name: "Fila do financeiro" });
}

describe("finance queue", () => {
  it("shows each waiting order with its figures and justification, in the order answered", async () => {
    renderQueue();
    await findQueue();

    expect(
      screen.getByText(
        "Pedidos barrados por crédito que os vendedores encaminharam. Aprovar envia o pedido ao ERP.",
      ),
    ).toBeVisible();
    expect(await screen.findByText("2 aguardando")).toBeVisible();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(2);
    const first = within(cards[0] as HTMLElement);
    expect(first.getByText("#1034")).toBeVisible();
    expect(first.getByText("Elétrica Juazeiro Ltda")).toBeVisible();
    expect(
      first.getByText("Patrícia Lins · encaminhado em 11/12 às 10:00"),
    ).toBeVisible();
    expect(first.getByText("“Cliente antigo, paga em dia”")).toBeVisible();
    for (const [label, value] of [
      ["Total", "R$ 51.351,20"],
      ["Disponível", "R$ 50.299,52"],
      ["Passou", "R$ 1.051,68"],
    ] as const) {
      expect(first.getByText(label)).toBeVisible();
      expect(first.getByText(value)).toBeVisible();
    }
    const second = within(cards[1] as HTMLElement);
    expect(second.getByText("#1040")).toBeVisible();
    expect(
      second.getByText("Juliana Freitas · encaminhado em 11/12 às 23:30"),
    ).toBeVisible();
  });

  it("opens an order to decide and returns to the queue", async () => {
    const user = userEvent.setup();
    const { router } = renderQueue();
    await findQueue();

    const first = (await screen.findAllByRole("article"))[0] as HTMLElement;
    await user.click(
      within(first).getByRole("link", {
        name: "Abrir e decidir: pedido #1034",
      }),
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Pedido #1034" }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe("/pedidos/1034");
    await user.click(screen.getByRole("link", { name: "Voltar" }));

    expect(await findQueue()).toBeVisible();
    expect(router.state.location.pathname).toBe("/fila");
  });

  it("says when no order is waiting", async () => {
    renderQueue(() => HttpResponse.json({ orders: [] }));
    await findQueue();

    expect(
      await screen.findByText("Nenhum pedido aguardando decisão"),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Quando um vendedor encaminhar um pedido barrado por crédito, ele aparece aqui.",
      ),
    ).toBeVisible();
    expect(screen.getByText("0 aguardando")).toBeVisible();
  });

  it("explains a failure and reads the queue again", async () => {
    const user = userEvent.setup();
    let fail = true;
    const { readings } = renderQueue(() =>
      fail
        ? HttpResponse.json({ status: 500, detail: "Falha." }, { status: 500 })
        : HttpResponse.json({ orders: [JUAZEIRO] }),
    );
    await findQueue();

    expect(
      await screen.findByText("Não foi possível carregar a fila."),
    ).toBeVisible();
    fail = false;
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByText("1 aguardando")).toBeVisible();
    expect(readings()).toBe(2);
  });
});
