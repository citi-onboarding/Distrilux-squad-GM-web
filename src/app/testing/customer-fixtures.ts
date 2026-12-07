import { http, HttpResponse } from "msw";

import { API_BASE_URL } from "./portal-fixtures";

/** Fictional customers of the routing tests; no real data. */
export const CUSTOMER_ROWS = [
  {
    code: "C0001",
    legalName: "Atacado Boa Vista Ltda",
    cnpj: "12345678000190",
    city: "Recife",
    state: "PE",
    sellerName: "Patrícia Lins",
    status: "ATIVO",
    availableCents: 3430000,
  },
  {
    code: "C0003",
    legalName: "Mercadinho Sol Nascente Ltda",
    cnpj: "98765432000110",
    city: "Olinda",
    state: "PE",
    sellerName: "Patrícia Lins",
    status: "BLOQUEADO",
    availableCents: null,
  },
] as const;

export function customerListBody({
  customers = CUSTOMER_ROWS,
  total = customers.length,
  page = 1,
}: {
  customers?: readonly object[];
  total?: number;
  page?: number;
} = {}) {
  return { customers, total, page, pageSize: 50 };
}

export const ACTIVE_PROFILE = {
  code: "C0001",
  legalName: "Atacado Boa Vista Ltda",
  cnpj: "12345678000190",
  city: "Recife",
  state: "PE",
  segment: "Supermercado",
  sellerName: "Patrícia Lins",
  status: "ATIVO",
  credit: {
    limitCents: 5000000,
    openCents: 1250000,
    overdueCents: 320000,
    availableCents: 3430000,
    canOrder: true,
    orderBlock: null,
  },
  overdueReceivables: [
    {
      number: 48211,
      installment: "2/3",
      dueOn: "2026-11-20",
      daysOverdue: 14,
      amountCents: 320000,
    },
  ],
  portalOrders: [],
  dataAsOf: "2026-12-04T21:49:00.000Z",
};

export const BLOCKED_MESSAGE =
  "Cliente bloqueado no ERP. Novos pedidos ficam indisponíveis até o financeiro liberar o cadastro.";

export const BLOCKED_PROFILE = {
  ...ACTIVE_PROFILE,
  code: "C0003",
  legalName: "Mercadinho Sol Nascente Ltda",
  status: "BLOQUEADO",
  credit: {
    ...ACTIVE_PROFILE.credit,
    canOrder: false,
    orderBlock: { reason: "customer-blocked", message: BLOCKED_MESSAGE },
  },
  overdueReceivables: [],
};

/** Answers every customer search with an empty page (screens that only pass through Clientes). */
export function emptyCustomersHandler() {
  return http.get(`${API_BASE_URL}/api/v1/customers`, () =>
    HttpResponse.json(customerListBody({ customers: [] })),
  );
}
