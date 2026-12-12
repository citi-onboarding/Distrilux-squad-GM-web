import { http, HttpResponse } from "msw";

import type { AuthenticatedUser, UserRole } from "@/features/auth/types/auth";

/** Shared fixtures of the routing tests of `src/app`. */
export const API_BASE_URL = "http://localhost:3001";

export const TEST_USERS: Record<UserRole, AuthenticatedUser> = {
  VENDEDOR: {
    id: "00000000-0000-4000-8000-000000000010",
    nome: "Patrícia Lins",
    email: "patricia.lins@distrilux.dev",
    papel: "VENDEDOR",
    vendedorErp: "Patrícia Lins",
  },
  GERENTE: {
    id: "00000000-0000-4000-8000-000000000020",
    nome: "Fernanda Cavalcanti",
    email: "fernanda.cavalcanti@distrilux.dev",
    papel: "GERENTE",
    vendedorErp: null,
  },
  FINANCEIRO: {
    id: "00000000-0000-4000-8000-000000000021",
    nome: "Sérgio Barros",
    email: "sergio.barros@distrilux.dev",
    papel: "FINANCEIRO",
    vendedorErp: null,
  },
  ADMINISTRADOR: {
    id: "00000000-0000-4000-8000-000000000030",
    nome: "Lucas Moura",
    email: "lucas.moura@distrilux.dev",
    papel: "ADMINISTRADOR",
    vendedorErp: null,
  },
};

/** Every resource synchronized at 11:50 in Recife, nothing stale. */
export const FRESH_SYNC_STATUS = {
  resources: ["customers", "products", "receivables"].map((resource) => ({
    resource,
    lastSuccessAt: "2026-11-30T14:50:00.000Z",
    stale: false,
  })),
  oldestSuccessAt: "2026-11-30T14:50:00.000Z",
  lastRun: null,
  erpUnavailable: false,
};

export function freshSyncStatusHandler() {
  return http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
    HttpResponse.json(FRESH_SYNC_STATUS),
  );
}

/** An empty commercial panel (S3-05), for screens that pass through `/painel`. */
export function emptyCommercialPanelHandlers() {
  return [
    http.get(`${API_BASE_URL}/api/v1/indicators/week`, () =>
      HttpResponse.json({
        currentWeek: { from: "2026-12-07", to: "2026-12-09", invoicedCents: 0 },
        previousWeek: {
          from: "2026-11-30",
          to: "2026-12-02",
          invoicedCents: 0,
        },
        bySeller: [],
        byState: [],
        overdueCustomers: 0,
        dataAsOf: null,
      }),
    ),
    http.get(`${API_BASE_URL}/api/v1/indicators/overdue`, () =>
      HttpResponse.json({
        customers: [],
        totalOverdueCents: 0,
        sellers: [],
        dataAsOf: null,
      }),
    ),
  ];
}

/** An empty Fila do financeiro (S3-14), for screens that pass through `/fila`. */
export function emptyFinanceQueueHandler() {
  return http.get(`${API_BASE_URL}/api/v1/finance-queue`, () =>
    HttpResponse.json({ orders: [] }),
  );
}

/** No customer at risk and no calls (S3-10), for screens that pass through them. */
export function emptyCustomerRiskHandlers() {
  return [
    http.get(`${API_BASE_URL}/api/v1/risk`, () =>
      HttpResponse.json({
        calculation: { calculatedAt: null, validation: null },
        customers: [],
        sellers: [],
        segments: [],
      }),
    ),
    http.get(`${API_BASE_URL}/api/v1/customers/:code/risk`, () =>
      HttpResponse.json({ risk: null, calculatedAt: null }),
    ),
    http.get(`${API_BASE_URL}/api/v1/customers/:code/calls`, () =>
      HttpResponse.json({ calls: [] }),
    ),
  ];
}

/** No historical load yet (S3-16), for screens that pass through `/carga`. */
export function emptyHistoricalLoadHandlers() {
  return [
    http.get(`${API_BASE_URL}/api/v1/historical-load/runs/latest`, () =>
      HttpResponse.json({ run: null }),
    ),
  ];
}

/** Empty user management response (S3-15), for screens that pass through `/usuarios`. */
export function emptyUsersHandler() {
  return http.get(`${API_BASE_URL}/api/v1/users`, () =>
    HttpResponse.json({ users: [], erpSellers: [] }),
  );
}
