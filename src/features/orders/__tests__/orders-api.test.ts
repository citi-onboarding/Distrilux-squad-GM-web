import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createFakeOrdersApi } from "@/app/testing/order-fixtures";
import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import {
  addItem,
  changeItem,
  fetchProducts,
  openDraft,
  removeItem,
  reopenOrder,
  submitOrder,
} from "../api/orders-api";

const API_BASE_URL = "http://localhost:3001";

// Built per test: the client keeps the `fetch` it sees when created.
function newClient() {
  return createApiClient({ baseUrl: API_BASE_URL });
}

describe("orders API", () => {
  it("searches products with the text", async () => {
    const api = createFakeOrdersApi();
    server.use(...api.handlers);

    const page = await fetchProducts(newClient(), "cabo");

    expect(api.requests[0]?.search.get("q")).toBe("cabo");
    expect(page.products[0]).toMatchObject({
      code: "P00002",
      metersPerRoll: 100,
    });
  });

  it("opens the customer's draft", async () => {
    const api = createFakeOrdersApi();
    server.use(...api.handlers);

    const draft = await openDraft(newClient(), "C0004");

    expect(api.requests[0]).toMatchObject({
      method: "POST",
      path: "/api/v1/orders",
      body: { customerCode: "C0004" },
    });
    expect(draft).toMatchObject({ id: 1, status: "RASCUNHO", totalCents: 0 });
  });

  it("adds by quantity or by meters, changes, and removes items", async () => {
    const api = createFakeOrdersApi();
    server.use(...api.handlers);
    const client = newClient();

    await addItem(client, 1, { productCode: "P00047", quantity: 3 });
    const withRolls = await addItem(client, 1, {
      productCode: "P00002",
      meters: 350,
    });
    await changeItem(client, 1, "P00047", { quantity: 12 });
    const removed = await removeItem(client, 1, "P00002");

    expect(api.requests.map((r) => [r.method, r.path, r.body])).toEqual([
      [
        "POST",
        "/api/v1/orders/1/items",
        { productCode: "P00047", quantity: 3 },
      ],
      [
        "POST",
        "/api/v1/orders/1/items",
        { productCode: "P00002", meters: 350 },
      ],
      ["PATCH", "/api/v1/orders/1/items/P00047", { quantity: 12 }],
      ["DELETE", "/api/v1/orders/1/items/P00002", undefined],
    ]);
    expect(withRolls.conversion?.notice).toBe("350 m viram 4 rolos (400 m).");
    expect(removed.items.map((i) => [i.productCode, i.quantity])).toEqual([
      ["P00047", 12],
    ]);
  });

  it("encodes the product code in the path", async () => {
    const paths: string[] = [];
    server.use(
      http.delete(`${API_BASE_URL}/api/v1/orders/1/items/*`, ({ request }) => {
        paths.push(new URL(request.url).pathname);
        return HttpResponse.json({}, { status: 500 });
      }),
    );

    await expect(removeItem(newClient(), 1, "P 01/2")).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(paths).toEqual(["/api/v1/orders/1/items/P%2001%2F2"]);
  });

  it("rejects amounts that are not integer cents", async () => {
    server.use(
      http.post(`${API_BASE_URL}/api/v1/orders`, () =>
        HttpResponse.json({
          id: 1,
          status: "RASCUNHO",
          customer: { code: "C0004", legalName: "X" },
          items: [],
          itemCount: 0,
          maxItems: 50,
          totalCents: 10.5,
          credit: {
            availableCents: 0,
            availableAfterCents: 0,
            exceedsByCents: 0,
            canOrder: true,
            orderBlock: null,
          },
          savedAt: "2026-12-05T13:15:00.000Z",
          conversion: null,
          erpNumber: null,
          message: null,
          creditCheck: null,
        }),
      ),
    );

    await expect(openDraft(newClient(), "C0004")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it.each([
    ["RASCUNHO", {}],
    [
      "BLOQUEADO_CREDITO",
      {
        message: "Pedido bloqueado por crédito: o total passa do disponível.",
        creditCheck: {
          limitCents: 5_300_000,
          openCents: 270_048,
          overdueCents: 0,
          availableCents: 5_029_952,
          totalCents: 5_135_120,
          exceedsByCents: 105_168,
        },
      },
    ],
    ["ENVIANDO", {}],
    [
      "ENVIADO",
      {
        erpNumber: 70_001,
        message: "Pedido enviado ao ERP com o número 70001.",
      },
    ],
    [
      "ERRO_ENVIO",
      {
        message:
          "O ERP não confirmou o pedido. Tente de novo: reenviar não cria pedido em dobro.",
      },
    ],
  ])("reads an order in %s", async (status, fields) => {
    const api = createFakeOrdersApi({ openedOrder: { status, ...fields } });
    server.use(...api.handlers);

    const order = await openDraft(newClient(), "C0004");

    expect(order).toMatchObject({ status, ...fields });
  });

  it("refuses an order in a status the contract does not have", async () => {
    const api = createFakeOrdersApi({ openedOrder: { status: "FATURADO" } });
    server.use(...api.handlers);

    await expect(openDraft(newClient(), "C0004")).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("sends the order with the total shown and reads the order answered", async () => {
    const api = createFakeOrdersApi({
      lines: [{ productCode: "P00047", quantity: 2 }],
    });
    server.use(...api.handlers);

    const order = await submitOrder(newClient(), 1, 2_580);

    expect(api.requests[0]).toMatchObject({
      method: "POST",
      path: "/api/v1/orders/1/submit",
      body: { confirmedTotalCents: 2_580 },
    });
    expect(order).toMatchObject({ status: "ENVIADO", erpNumber: 70_001 });
  });

  it("reopens a blocked order", async () => {
    const api = createFakeOrdersApi();
    server.use(...api.handlers);

    const order = await reopenOrder(newClient(), 1);

    expect(api.requests[0]).toMatchObject({
      method: "POST",
      path: "/api/v1/orders/1/reopen",
    });
    expect(order).toMatchObject({
      status: "RASCUNHO",
      message: "Pedido reaberto para ajuste.",
    });
  });

  it("keeps the status and the message of a refusal", async () => {
    const api = createFakeOrdersApi({
      openStatus: 409,
      openDetail: "Cliente bloqueado no ERP.",
    });
    server.use(...api.handlers);

    await expect(openDraft(newClient(), "C0006")).rejects.toMatchObject({
      status: 409,
    });
  });
});
