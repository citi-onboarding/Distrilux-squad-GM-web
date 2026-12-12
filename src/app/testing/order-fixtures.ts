import { delay, http, HttpResponse } from "msw";

import { API_BASE_URL } from "./portal-fixtures";

/** Fictional catalog of the usability prototype; no real data. */
export const CATALOG = [
  {
    code: "P00002",
    description: "Cabo flexível 2,5mm² 750V",
    unit: "RL",
    listPriceCents: 29_900,
    metersPerRoll: 100,
    active: true,
  },
  {
    code: "P00030",
    description: "Fita LED 5m 12V",
    unit: "RL",
    listPriceCents: 7_900,
    metersPerRoll: 5,
    active: true,
  },
  {
    code: "P00047",
    description: "Tomada 2P+T 10A branca",
    unit: "UN",
    listPriceCents: 1_290,
    metersPerRoll: null,
    active: true,
  },
  {
    code: "P00050",
    description: "Interruptor paralelo",
    unit: "UN",
    listPriceCents: 1_550,
    metersPerRoll: null,
    active: true,
  },
] as const;

type CatalogProduct =
  | (typeof CATALOG)[number]
  | {
      code: string;
      description: string;
      unit: string;
      listPriceCents: number;
      metersPerRoll: number | null;
      active: boolean;
      /** Only the catalog reads it (S3-19). */
      category?: string;
    };

export const CUSTOMER = {
  code: "C0004",
  legalName: "Distribuidora Casa Forte EIRELI",
};
export const BLOCKED_MESSAGE =
  "Cliente bloqueado no ERP. Novos pedidos ficam indisponíveis até o financeiro liberar o cadastro.";

export const SENT_MESSAGE = "Pedido enviado ao ERP com o número 70001.";

/**
 * How the fake API answers a sending: the order's fields after it (status,
 * erpNumber, message, ...), a Problem Details refusal, or a network failure.
 */
export type FakeSubmitAnswer =
  | { order: Record<string, unknown> }
  | { problem: number; detail: string }
  | "network";

export interface FakeOrdersApiOptions {
  /** Lines already in the draft when the screen opens. */
  lines?: { productCode: string; quantity: number }[];
  availableCents?: number;
  catalog?: CatalogProduct[];
  /** Answer for opening the draft instead of the fake draft (403, 404, 409, 500). */
  openStatus?: number;
  openDetail?: string;
  /** How many openings fail with 500 before the draft opens. */
  openFailures?: number;
  /** Times of the last save, one per save; the first is the opening. */
  savedTimes?: string[];
  /** Delay of item changes, to see "Salvando...". */
  changeDelayMs?: number;
  /** How many quantity changes fail with 500 before they are saved. */
  quantityChangeFailures?: number;
  /** Fields of the opened order to answer instead of the draft's (status, erpNumber, ...). */
  openedOrder?: Record<string, unknown>;
  /** Fields of the order from the second opening on, as if another tab or the ERP changed it. */
  reopenedOrder?: Record<string, unknown>;
  /** Answers of POST /orders/1/submit, one per sending; the last repeats. */
  submitAnswers?: FakeSubmitAnswer[];
  /** Delay of a sending, to see "Enviando ao ERP...". */
  submitDelayMs?: number;
  /** A refusal of POST /orders/1/forward, or a network failure, instead of the forward (S3-14). */
  forwardAnswer?: { problem: number; detail: string } | "network";
}

export interface RecordedRequest {
  method: string;
  path: string;
  search: URLSearchParams;
  body: unknown;
}

/** A small stand-in for the pta-api draft routes: MSW only simulates HTTP. */
export function createFakeOrdersApi({
  lines = [],
  availableCents = 22_257_568,
  catalog = [...CATALOG],
  openStatus,
  openDetail,
  openFailures = 0,
  savedTimes = [
    "2026-12-05T13:15:00.000Z",
    "2026-12-05T13:20:00.000Z",
    "2026-12-05T13:25:00.000Z",
  ],
  changeDelayMs = 0,
  quantityChangeFailures = 0,
  openedOrder = {},
  reopenedOrder,
  submitAnswers = [
    { order: { status: "ENVIADO", erpNumber: 70_001, message: SENT_MESSAGE } },
  ],
  submitDelayMs = 0,
  forwardAnswer,
}: FakeOrdersApiOptions = {}) {
  const requests: RecordedRequest[] = [];
  let draftLines = lines.map((line) => ({ ...line }));
  let saves = 0;
  let failuresLeft = openFailures;
  let changeFailuresLeft = quantityChangeFailures;
  // The order's fields set by the last sending or reopening, kept on opening.
  let orderFields: Record<string, unknown> = { ...openedOrder };
  let sendings = 0;
  let openings = 0;
  // Opening after a sent order answers a new draft, like pta-api.
  let sent = false;

  function product(code: string) {
    return catalog.find((p) => p.code === code);
  }

  function draft(conversion: object | null = null) {
    const items = draftLines.map((line) => {
      const p = product(line.productCode);
      const unitPriceCents = p?.listPriceCents ?? 0;
      return {
        productCode: line.productCode,
        description: p?.description ?? "Produto fora do catálogo",
        unit: p?.unit ?? "",
        unitPriceCents,
        quantity: line.quantity,
        subtotalCents: unitPriceCents * line.quantity,
        metersPerRoll: p?.metersPerRoll ?? null,
        active: p?.active ?? false,
      };
    });
    const totalCents = items.reduce((sum, item) => sum + item.subtotalCents, 0);
    const after = availableCents - totalCents;
    return {
      id: 1,
      status: "RASCUNHO",
      customer: CUSTOMER,
      items,
      itemCount: items.length,
      maxItems: 50,
      totalCents,
      credit: {
        availableCents,
        availableAfterCents: after,
        exceedsByCents: after < 0 ? -after : 0,
        canOrder: true,
        orderBlock: null,
      },
      savedAt: savedTimes[Math.min(saves, savedTimes.length - 1)],
      conversion,
      // The S2-09 fields of pta-api's OrderResponse.
      erpNumber: null,
      message: null,
      creditCheck: null,
    };
  }

  function problem(status: number, detail: string) {
    return HttpResponse.json({ status, detail }, { status });
  }

  async function record(request: Request) {
    const url = new URL(request.url);
    const text =
      request.method === "GET" || request.method === "DELETE"
        ? ""
        : await request.text();
    requests.push({
      method: request.method,
      path: url.pathname,
      search: url.searchParams,
      body: text === "" ? undefined : (JSON.parse(text) as unknown),
    });
  }

  const handlers = [
    http.get(
      `${API_BASE_URL}/api/v1/products/categories`,
      async ({ request }) => {
        await record(request);
        const counts = new Map<string, number>();
        for (const p of catalog) {
          const category = "category" in p ? p.category : undefined;
          if (!p.active || category === undefined) continue;
          counts.set(category, (counts.get(category) ?? 0) + 1);
        }
        return HttpResponse.json({
          categories: [...counts.entries()]
            .sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
            .map(([name, products]) => ({ name, products })),
        });
      },
    ),
    http.get(`${API_BASE_URL}/api/v1/products`, async ({ request }) => {
      await record(request);
      const params = new URL(request.url).searchParams;
      const q = (params.get("q") ?? "").toLowerCase();
      const category = params.get("category") ?? "";
      const page = Number(params.get("page") ?? "1");
      const found = catalog.filter(
        (p) =>
          p.active &&
          (category === "" || ("category" in p && p.category === category)) &&
          (p.description.toLowerCase().includes(q) ||
            p.code.toLowerCase().includes(q)),
      );
      return HttpResponse.json({
        products: found.slice((page - 1) * 20, page * 20).map((p) => ({
          code: p.code,
          description: p.description,
          unit: p.unit,
          listPriceCents: p.listPriceCents,
          metersPerRoll: p.metersPerRoll,
        })),
        total: found.length,
        page,
        pageSize: 20,
      });
    }),
    http.post(`${API_BASE_URL}/api/v1/orders`, async ({ request }) => {
      await record(request);
      if (openStatus !== undefined)
        return problem(openStatus, openDetail ?? "Falha.");
      if (failuresLeft > 0) {
        failuresLeft -= 1;
        return problem(500, "Falha.");
      }
      openings += 1;
      if (openings > 1 && reopenedOrder !== undefined) {
        orderFields = { ...orderFields, ...reopenedOrder };
      }
      if (sent) {
        sent = false;
        draftLines = [];
        orderFields = {};
        return HttpResponse.json(draft(), { status: 201 });
      }
      return HttpResponse.json(
        { ...draft(), ...orderFields },
        { status: lines.length > 0 ? 200 : 201 },
      );
    }),
    http.post(`${API_BASE_URL}/api/v1/orders/1/items`, async ({ request }) => {
      await record(request);
      await delay(changeDelayMs);
      const body = requests.at(-1)?.body as {
        productCode: string;
        quantity?: number;
        meters?: number;
      };
      const p = product(body.productCode);
      if (!p?.active)
        return problem(422, "Produto inativo ou fora do catálogo.");
      let quantity = body.quantity ?? 0;
      let conversion: object | null = null;
      if (body.meters !== undefined) {
        if (p.metersPerRoll === null)
          return problem(422, "Este produto não é vendido em rolo.");
        quantity = Math.ceil(body.meters / p.metersPerRoll);
        const held = quantity * p.metersPerRoll;
        conversion = {
          productCode: p.code,
          meters: body.meters,
          rolls: quantity,
          metersInRolls: held,
          notice:
            held === body.meters
              ? `${String(body.meters)} m são ${String(quantity)} rolos.`
              : `${String(body.meters)} m viram ${String(quantity)} rolos (${String(held)} m).`,
        };
      }
      const existing = draftLines.find((line) => line.productCode === p.code);
      if ((existing?.quantity ?? 0) + quantity > 9_999) {
        return problem(422, "A quantidade de um item vai de 1 a 9.999.");
      }
      if (!existing && draftLines.length >= 50) {
        return problem(422, "O pedido já tem 50 itens, o máximo permitido.");
      }
      draftLines = existing
        ? draftLines.map((line) =>
            line === existing
              ? { ...line, quantity: line.quantity + quantity }
              : line,
          )
        : [...draftLines, { productCode: p.code, quantity }];
      saves += 1;
      return HttpResponse.json(draft(conversion));
    }),
    http.patch(
      `${API_BASE_URL}/api/v1/orders/1/items/:productCode`,
      async ({ request, params }) => {
        await record(request);
        await delay(changeDelayMs);
        if (changeFailuresLeft > 0) {
          changeFailuresLeft -= 1;
          return problem(500, "Falha.");
        }
        const body = requests.at(-1)?.body as { quantity: number };
        draftLines = draftLines.map((line) =>
          line.productCode === params.productCode
            ? { ...line, quantity: body.quantity }
            : line,
        );
        saves += 1;
        return HttpResponse.json(draft());
      },
    ),
    http.delete(
      `${API_BASE_URL}/api/v1/orders/1/items/:productCode`,
      async ({ request, params }) => {
        await record(request);
        draftLines = draftLines.filter(
          (line) => line.productCode !== params.productCode,
        );
        saves += 1;
        return HttpResponse.json(draft());
      },
    ),
  ];

  handlers.push(
    http.post(`${API_BASE_URL}/api/v1/orders/1/submit`, async ({ request }) => {
      await record(request);
      await delay(submitDelayMs);
      const answer =
        submitAnswers[Math.min(sendings, submitAnswers.length - 1)];
      sendings += 1;
      if (answer === undefined || answer === "network") {
        return HttpResponse.error();
      }
      if ("problem" in answer) return problem(answer.problem, answer.detail);
      orderFields = { ...orderFields, ...answer.order };
      sent = orderFields.status === "ENVIADO";
      return HttpResponse.json({ ...draft(), ...orderFields });
    }),
    // S2-11 reads: the order by id, its history, and the list, from the same state.
    http.get(`${API_BASE_URL}/api/v1/orders`, async ({ request }) => {
      await record(request);
      const order = { ...draft(), ...orderFields } as ReturnType<typeof draft>;
      return HttpResponse.json({
        orders: [
          {
            id: order.id,
            status: order.status,
            customer: order.customer,
            sellerName: "Patrícia Lins",
            createdAt: "2026-12-05T13:15:00.000Z",
            statusChangedAt: "2026-12-05T13:15:00.000Z",
            erpNumber: order.erpNumber,
            itemCount: order.itemCount,
            totalCents: order.totalCents,
          },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
      });
    }),
    http.get(`${API_BASE_URL}/api/v1/orders/1`, async ({ request }) => {
      await record(request);
      return HttpResponse.json({ ...draft(), ...orderFields });
    }),
    http.get(`${API_BASE_URL}/api/v1/orders/1/history`, async ({ request }) => {
      await record(request);
      return HttpResponse.json({
        history: [
          {
            fromStatus: null,
            toStatus: "RASCUNHO",
            at: "2026-12-05T13:15:00.000Z",
            by: "Patrícia Lins",
            message: null,
          },
        ],
      });
    }),
    // S3-14: the forward of a blocked order; `forwardAnswer` overrides it.
    http.post(
      `${API_BASE_URL}/api/v1/orders/1/forward`,
      async ({ request }) => {
        await record(request);
        if (forwardAnswer === "network") return HttpResponse.error();
        if (forwardAnswer !== undefined) {
          return problem(forwardAnswer.problem, forwardAnswer.detail);
        }
        const body = requests.at(-1)?.body as { justification: string };
        orderFields = {
          ...orderFields,
          status: "AGUARDANDO_FINANCEIRO",
          message: "Pedido encaminhado ao financeiro.",
          justification: body.justification,
        };
        return HttpResponse.json({ ...draft(), ...orderFields });
      },
    ),
    http.post(`${API_BASE_URL}/api/v1/orders/1/reopen`, async ({ request }) => {
      await record(request);
      orderFields = {
        status: "RASCUNHO",
        message: "Pedido reaberto para ajuste.",
      };
      return HttpResponse.json({ ...draft(), ...orderFields });
    }),
  );

  return { handlers, requests };
}

/** Fifty products sold by unit, to fill a draft. */
export function fiftyProducts(): CatalogProduct[] {
  return Array.from({ length: 51 }, (_, index) => ({
    code: `P2${String(index).padStart(4, "0")}`,
    description: `Peça de teste ${String(index)}`,
    unit: "UN",
    listPriceCents: 100,
    metersPerRoll: null,
    active: true,
  }));
}
