import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { server } from "@/shared/testing/msw/server";

import {
  approveOrder,
  fetchFinanceQueue,
  fetchOrder,
  forwardOrder,
  refuseOrder,
} from "../api/orders-api";

const API_BASE_URL = "http://localhost:3001";

function newClient() {
  return createApiClient({ baseUrl: API_BASE_URL });
}

const WAITING = {
  id: 1034,
  status: "AGUARDANDO_FINANCEIRO",
  customer: { code: "C0003", legalName: "Elétrica Juazeiro Ltda" },
  items: [],
  itemCount: 0,
  maxItems: 50,
  totalCents: 5_135_120,
  credit: {
    availableCents: 5_029_952,
    availableAfterCents: -105_168,
    exceedsByCents: 105_168,
    canOrder: true,
    orderBlock: null,
  },
  savedAt: "2026-12-11T13:05:00.000Z",
  conversion: null,
  erpNumber: null,
  message: "Pedido encaminhado ao financeiro.",
  creditCheck: {
    limitCents: 5_300_000,
    openCents: 270_048,
    overdueCents: 0,
    availableCents: 5_029_952,
    totalCents: 5_135_120,
    exceedsByCents: 105_168,
  },
  justification: "Cliente antigo, paga em dia",
  refusalReason: null,
};

describe("forwarding an order to finance", () => {
  it("posts the justification and reads the order waiting for finance", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(
        `${API_BASE_URL}/api/v1/orders/1034/forward`,
        async ({ request }) => {
          bodies.push(await request.json());
          return HttpResponse.json(WAITING);
        },
      ),
    );

    const order = await forwardOrder(
      newClient(),
      1034,
      "Cliente antigo, paga em dia",
    );

    expect(bodies).toEqual([{ justification: "Cliente antigo, paga em dia" }]);
    expect(order).toMatchObject({
      status: "AGUARDANDO_FINANCEIRO",
      justification: "Cliente antigo, paga em dia",
      refusalReason: null,
    });
  });
});

describe("reading an order of the finance queue", () => {
  it("reads a refused order with its reason", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/orders/1034`, () =>
        HttpResponse.json({
          ...WAITING,
          status: "RECUSADO",
          refusalReason: "Títulos vencidos",
        }),
      ),
    );

    const order = await fetchOrder(newClient(), 1034);

    expect(order).toMatchObject({
      status: "RECUSADO",
      refusalReason: "Títulos vencidos",
    });
  });

  it("reads an answer of an API without the new fields as none", async () => {
    const { justification, refusalReason, ...older } = WAITING;
    void justification;
    void refusalReason;
    server.use(
      http.get(`${API_BASE_URL}/api/v1/orders/1034`, () =>
        HttpResponse.json({ ...older, status: "BLOQUEADO_CREDITO" }),
      ),
    );

    const order = await fetchOrder(newClient(), 1034);

    expect(order).toMatchObject({ justification: null, refusalReason: null });
  });
});

describe("the finance queue and its decisions", () => {
  it("reads the orders waiting for finance", async () => {
    const queued = {
      id: 1034,
      customer: { code: "C0003", legalName: "Elétrica Juazeiro Ltda" },
      sellerName: "Patrícia Lins",
      forwardedAt: "2026-12-11T13:00:00.000Z",
      justification: "Cliente antigo, paga em dia",
      totalCents: 5_135_120,
      availableCents: 5_029_952,
      exceedsByCents: 105_168,
    };
    server.use(
      http.get(`${API_BASE_URL}/api/v1/finance-queue`, () =>
        HttpResponse.json({ orders: [queued] }),
      ),
    );

    expect(await fetchFinanceQueue(newClient())).toEqual({ orders: [queued] });
  });

  it("approves with the total shown and refuses with the reason", async () => {
    const bodies: Record<string, unknown> = {};
    server.use(
      http.post(
        `${API_BASE_URL}/api/v1/orders/1034/approve`,
        async ({ request }) => {
          bodies.approve = await request.json();
          return HttpResponse.json({
            ...WAITING,
            status: "ENVIADO",
            erpNumber: 70_002,
          });
        },
      ),
      http.post(
        `${API_BASE_URL}/api/v1/orders/1034/refuse`,
        async ({ request }) => {
          bodies.refuse = await request.json();
          return HttpResponse.json({
            ...WAITING,
            status: "RECUSADO",
            refusalReason: "Títulos vencidos",
          });
        },
      ),
    );

    const approved = await approveOrder(newClient(), 1034, 5_135_120);
    const refused = await refuseOrder(newClient(), 1034, "Títulos vencidos");

    expect(bodies).toEqual({
      approve: { confirmedTotalCents: 5_135_120 },
      refuse: { reason: "Títulos vencidos" },
    });
    expect(approved.status).toBe("ENVIADO");
    expect(refused.refusalReason).toBe("Títulos vencidos");
  });
});
