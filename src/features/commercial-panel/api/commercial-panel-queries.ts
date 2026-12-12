import { useQuery } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  fetchMonthlyInvoicing,
  fetchOverdueList,
  fetchPanelWeek,
} from "./commercial-panel-api";

const PANEL_STALE_MS = 30_000;

export const commercialPanelQueryKeys = {
  all: ["commercial-panel"] as const,
  week: (semana: string | null) =>
    ["commercial-panel", "week", semana] as const,
  overdue: (carteira: string | null) =>
    ["commercial-panel", "overdue", carteira] as const,
  monthly: ["commercial-panel", "monthly"] as const,
};

export function usePanelWeekQuery(
  client: ApiClient,
  semana: string | null,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: commercialPanelQueryKeys.week(semana),
    queryFn: ({ signal }) => fetchPanelWeek(client, semana, signal),
    staleTime: PANEL_STALE_MS,
    retry: false,
    enabled,
  });
}

export function useOverdueListQuery(
  client: ApiClient,
  carteira: string | null,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: commercialPanelQueryKeys.overdue(carteira),
    queryFn: ({ signal }) => fetchOverdueList(client, carteira, signal),
    staleTime: PANEL_STALE_MS,
    retry: false,
    enabled,
  });
}

export function useMonthlyInvoicingQuery(
  client: ApiClient,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: commercialPanelQueryKeys.monthly,
    queryFn: ({ signal }) => fetchMonthlyInvoicing(client, signal),
    staleTime: PANEL_STALE_MS,
    retry: false,
    enabled,
  });
}
