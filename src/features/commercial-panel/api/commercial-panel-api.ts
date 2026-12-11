import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  monthlyInvoicingSchema,
  overdueListSchema,
  panelWeekSchema,
  type MonthlyInvoicing,
  type OverdueList,
  type PanelWeek,
} from "./commercial-panel-schemas";

/** The week of the given Monday, or the current week when `semana` is null. */
export async function fetchPanelWeek(
  client: ApiClient,
  semana: string | null,
  signal?: AbortSignal,
): Promise<PanelWeek> {
  return client.request("/api/v1/indicators/week", {
    method: "GET",
    schema: panelWeekSchema,
    params: { semana },
    signal,
  });
}

/** Every late customer, or those of one portfolio. */
export async function fetchOverdueList(
  client: ApiClient,
  carteira: string | null,
  signal?: AbortSignal,
): Promise<OverdueList> {
  return client.request("/api/v1/indicators/overdue", {
    method: "GET",
    schema: overdueListSchema,
    params: { vendedor: carteira },
    signal,
  });
}

/** The invoicing per month since January 2025, history and ERP apart. */
export async function fetchMonthlyInvoicing(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<MonthlyInvoicing> {
  return client.request("/api/v1/indicators/monthly", {
    method: "GET",
    schema: monthlyInvoicingSchema,
    signal,
  });
}
