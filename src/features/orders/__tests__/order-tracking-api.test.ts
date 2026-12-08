import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { fetchOrder, fetchOrderHistory, fetchOrders } from "../api/orders-api";

const API_BASE_URL = "http://localhost:3001";

function newClient() {
  return createApiClient({ baseUrl: API_BASE_URL });
}

const LISTED_ORDER = {
  id: 1032,
  status: "ENVIADO",
  customer: { code: "C0003", legalName: "Elétrica Juazeiro Ltda" },
  sellerName: "Patrícia Lins",
  createdAt: "2026-12-07T13:00:00.000Z",
  statusChangedAt: "2026-12-07T13:05:00.000Z",
  erpNumber: 70_001,
  itemCount: 2,
  totalCents: 4_995_800,
};

const ORDER = {
  id: 1032,
  status: "ENVIADO",
  customer: { code: "C0003", legalName: "Elétrica Juazeiro Ltda" },
  items: [],
  itemCount: 0,
  maxItems: 50,
  totalCents: 4_995_800,
  credit: {
    availableCents: 0,
    availableAfterCents: 0,
    exceedsByCents: 0,
    canOrder: true,
    orderBlock: null,
  },
  savedAt: "2026-12-07T13:05:00.000Z",
  conversion: null,
  erpNumber: 70_001,
  message: "Pedido enviado ao ERP com o número 70001.",
  creditCheck: null,
};

const HISTORY = [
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
    message: "Pedido enviado ao ERP com o número 70001.",
  },
];

describe("order tracking API", () => {
  it("lists orders with the filters and the page", async () => {
    let asked: URL | undefined;
    server.use(
      http.get(`${API_BASE_URL}/api/v1/orders`, ({ request }) => {
        asked = new URL(request.url);
        return HttpResponse.json({
          orders: [LISTED_ORDER],
          total: 21,
          page: 2,
          pageSize: 20,
        });
      }),
    );

    const list = await fetchOrders(newClient(), {
      busca: "juazeiro",
      status: "ENVIADO",
      vendedor: "Patrícia Lins",
      pagina: 2,
    });

    expect(asked?.searchParams.get("q")).toBe("juazeiro");
    expect(asked?.searchParams.get("status")).toBe("ENVIADO");
    expect(asked?.searchParams.get("vendedor")).toBe("Patrícia Lins");
    expect(asked?.searchParams.get("page")).toBe("2");
    expect(list).toMatchObject({ total: 21, page: 2, pageSize: 20 });
    expect(list.orders[0]).toMatchObject({
      id: 1032,
      sellerName: "Patrícia Lins",
      erpNumber: 70_001,
    });
  });

  it("leaves out the filters that are empty", async () => {
    let asked: URL | undefined;
    server.use(
      http.get(`${API_BASE_URL}/api/v1/orders`, ({ request }) => {
        asked = new URL(request.url);
        return HttpResponse.json({
          orders: [],
          total: 0,
          page: 1,
          pageSize: 20,
        });
      }),
    );

    await fetchOrders(newClient(), {
      busca: "",
      status: null,
      vendedor: "",
      pagina: 1,
    });

    expect([...(asked?.searchParams.keys() ?? [])]).toEqual(["page"]);
  });

  it("refuses a list outside the contract", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/orders`, () =>
        HttpResponse.json({
          orders: [{ ...LISTED_ORDER, status: "FATURADO" }],
          total: 1,
          page: 1,
          pageSize: 20,
        }),
      ),
    );

    await expect(
      fetchOrders(newClient(), {
        busca: "",
        status: null,
        vendedor: "",
        pagina: 1,
      }),
    ).rejects.toBeInstanceOf(ApiContractError);
  });

  it("reads one order by its id", async () => {
    let path: string | undefined;
    server.use(
      http.get(`${API_BASE_URL}/api/v1/orders/:id`, ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json(ORDER);
      }),
    );

    const order = await fetchOrder(newClient(), 1032);

    expect(path).toBe("/api/v1/orders/1032");
    expect(order).toMatchObject({ id: 1032, erpNumber: 70_001 });
  });

  it("keeps the status of a refused reading", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/orders/:id`, () =>
        HttpResponse.json(
          {
            type: "about:blank",
            title: "Forbidden",
            status: 403,
            detail: "Este pedido é de outra carteira.",
          },
          {
            status: 403,
            headers: { "Content-Type": "application/problem+json" },
          },
        ),
      ),
    );

    const reading = fetchOrder(newClient(), 1032);

    await expect(reading).rejects.toBeInstanceOf(ApiError);
    await expect(reading).rejects.toMatchObject({ status: 403 });
  });

  it("reads the status history of an order", async () => {
    let path: string | undefined;
    server.use(
      http.get(`${API_BASE_URL}/api/v1/orders/:id/history`, ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json({ history: HISTORY });
      }),
    );

    const history = await fetchOrderHistory(newClient(), 1032);

    expect(path).toBe("/api/v1/orders/1032/history");
    expect(history.history).toHaveLength(3);
    expect(history.history[0]).toMatchObject({
      fromStatus: null,
      toStatus: "RASCUNHO",
      by: "Patrícia Lins",
    });
  });

  it("refuses a history outside the contract", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/orders/:id/history`, () =>
        HttpResponse.json({
          history: [{ ...HISTORY[0], by: 7 }],
        }),
      ),
    );

    await expect(fetchOrderHistory(newClient(), 1032)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });
});
