import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  overdueListSchema,
  panelWeekSchema,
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
