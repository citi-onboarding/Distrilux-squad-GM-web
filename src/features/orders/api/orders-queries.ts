import { useRef } from "react";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import {
  addItem,
  approveOrder,
  fetchFinanceQueue,
  changeItem,
  fetchOrder,
  fetchOrderHistory,
  fetchCatalogPage,
  fetchOrders,
  fetchProductCategories,
  fetchProducts,
  forwardOrder,
  openDraft,
  refuseOrder,
  removeItem,
  reopenOrder,
  submitOrder,
  type AddItemBody,
  type OrderListFilters,
} from "./orders-api";
import type { Draft } from "./orders-schemas";

const PRODUCTS_STALE_MS = 60_000;
/** Products are searched from this many characters on. */
export const MIN_PRODUCT_SEARCH_LENGTH = 2;

export const orderQueryKeys = {
  all: ["orders"] as const,
  draft: (customerCode: string) => ["orders", "draft", customerCode] as const,
  products: (q: string) => ["orders", "products", q] as const,
  categories: ["orders", "categories"] as const,
  catalog: (q: string, category: string | null, page: number) =>
    ["orders", "catalog", q, category, page] as const,
  list: (filters: OrderListFilters) => ["orders", "list", filters] as const,
  order: (orderId: number) => ["orders", "order", orderId] as const,
  history: (orderId: number) => ["orders", "history", orderId] as const,
  financeQueue: ["orders", "finance-queue"] as const,
};

// Opening is idempotent on the API (it answers the open order in any status
// but ENVIADO), so a query fits; no retry and no refetch on focus, since every
// change returns the whole order. A sent order is never the open one, so it is
// read again on the next opening.
export function draftQueryOptions(client: ApiClient, customerCode: string) {
  return queryOptions({
    queryKey: orderQueryKeys.draft(customerCode),
    queryFn: ({ signal }) => openDraft(client, customerCode, signal),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: (query) =>
      query.state.data?.status === "ENVIADO" ? 0 : Infinity,
  });
}

/** Forgets the customer's sent order and opens their order again: a new draft. */
export function useStartNewOrder(customerCode: string) {
  const queryClient = useQueryClient();
  return () =>
    void queryClient.resetQueries({
      queryKey: orderQueryKeys.draft(customerCode),
    });
}

/** The customer's order as last saved, which may be newer than the one rendered. */
export function useSavedOrder(customerCode: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.getQueryData<Draft>(orderQueryKeys.draft(customerCode));
}

export function useDraftQuery(client: ApiClient, customerCode: string | null) {
  return useQuery({
    ...draftQueryOptions(client, customerCode ?? ""),
    enabled: customerCode !== null,
  });
}

export function useProductSearchQuery(client: ApiClient, q: string) {
  return useQuery({
    queryKey: orderQueryKeys.products(q),
    queryFn: ({ signal }) => fetchProducts(client, q, signal),
    enabled: q.length >= MIN_PRODUCT_SEARCH_LENGTH,
    staleTime: PRODUCTS_STALE_MS,
    retry: false,
  });
}

/** The categories of the catalog, read only while it is open (S3-19). */
export function useProductCategoriesQuery(client: ApiClient, enabled: boolean) {
  return useQuery({
    queryKey: orderQueryKeys.categories,
    queryFn: ({ signal }) => fetchProductCategories(client, signal),
    enabled,
    staleTime: PRODUCTS_STALE_MS,
    retry: false,
  });
}

/** A page of the catalog: any text, even empty, with the category (S3-19). */
export function useCatalogPageQuery(
  client: ApiClient,
  params: { q: string; category: string | null; page: number },
  enabled: boolean,
) {
  return useQuery({
    queryKey: orderQueryKeys.catalog(params.q, params.category, params.page),
    queryFn: ({ signal }) => fetchCatalogPage(client, params, signal),
    enabled,
    staleTime: PRODUCTS_STALE_MS,
    retry: false,
  });
}

/** What happened to a change: saved, refused or failed, or not sent while another is saving. */
export type ChangeOutcome = "saved" | "failed" | "busy";

export type DraftChange =
  | { kind: "add"; body: AddItemBody }
  | { kind: "change"; productCode: string; quantity: number }
  | { kind: "remove"; productCode: string };

/** Every change answers the whole draft, which replaces the cached one. */
export function useDraftChangeMutation(client: ApiClient, draft: Draft) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: DraftChange) => {
      switch (change.kind) {
        case "add":
          return addItem(client, draft.id, change.body);
        case "change":
          return changeItem(client, draft.id, change.productCode, {
            quantity: change.quantity,
          });
        case "remove":
          return removeItem(client, draft.id, change.productCode);
      }
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(
        orderQueryKeys.draft(updated.customer.code),
        updated,
      );
    },
  });
}

/**
 * Sends one change at a time: another change while one is saving is not sent
 * ("busy"). `whenSaved` answers the outcome of the change being saved, if any,
 * so leaving can wait for it.
 */
export function useDraftChanges(client: ApiClient, draft: Draft) {
  const mutation = useDraftChangeMutation(client, draft);
  const saving = useRef<Promise<ChangeOutcome> | null>(null);

  function send(change: DraftChange): Promise<ChangeOutcome> {
    if (saving.current !== null) return Promise.resolve("busy");
    const outcome = mutation
      .mutateAsync(change)
      .then(
        (): ChangeOutcome => "saved",
        (): ChangeOutcome => "failed",
      )
      .finally(() => {
        saving.current = null;
      });
    saving.current = outcome;
    return outcome;
  }

  function whenSaved(): Promise<ChangeOutcome | null> {
    return saving.current ?? Promise.resolve(null);
  }

  return {
    send,
    whenSaved,
    isPending: mutation.isPending,
    error: mutation.isError ? mutation.error : null,
  };
}

export type OrderAction =
  | { kind: "submit"; confirmedTotalCents: number }
  | { kind: "reopen" }
  | { kind: "forward"; justification: string }
  | { kind: "approve"; confirmedTotalCents: number }
  | { kind: "refuse"; reason: string };

function runOrderAction(
  client: ApiClient,
  orderId: number,
  action: OrderAction,
): Promise<Draft> {
  switch (action.kind) {
    case "submit":
      return submitOrder(client, orderId, action.confirmedTotalCents);
    case "reopen":
      return reopenOrder(client, orderId);
    case "forward":
      return forwardOrder(client, orderId, action.justification);
    case "approve":
      return approveOrder(client, orderId, action.confirmedTotalCents);
    case "refuse":
      return refuseOrder(client, orderId, action.reason);
  }
}

/** The order may have changed on the server: a conflict, or no answer to read. */
/**
 * The other cached copies of an order (by id, its history, list pages) are read
 * again after an action changed it, so no screen of this tab shows it as before.
 */
function markOrderCopiesStale(
  queryClient: ReturnType<typeof useQueryClient>,
  orderId: number,
  { exceptById = false }: { exceptById?: boolean } = {},
) {
  if (!exceptById) {
    void queryClient.invalidateQueries({
      queryKey: orderQueryKeys.order(orderId),
    });
  }
  void queryClient.invalidateQueries({
    queryKey: orderQueryKeys.history(orderId),
  });
  void queryClient.invalidateQueries({
    queryKey: [...orderQueryKeys.all, "list"],
  });
  void queryClient.invalidateQueries({
    queryKey: orderQueryKeys.financeQueue,
  });
}

function orderMayHaveChanged(error: unknown): boolean {
  return (
    !(error instanceof ApiError) || error.status === 409 || error.status >= 500
  );
}

/**
 * Sends the order to the ERP or reopens it. The answer replaces the cached
 * order; after a conflict or a failure without an answer, the order is read
 * again, since its status may have changed on the server.
 */
export function useOrderAction(client: ApiClient, draft: Draft) {
  const queryClient = useQueryClient();
  const key = orderQueryKeys.draft(draft.customer.code);
  return useMutation({
    mutationFn: (action: OrderAction) =>
      runOrderAction(client, draft.id, action),
    onSuccess: (updated) => {
      queryClient.setQueryData(key, updated);
      markOrderCopiesStale(queryClient, draft.id);
    },
    onError: (error) => {
      if (orderMayHaveChanged(error)) {
        void queryClient.invalidateQueries({ queryKey: key });
        markOrderCopiesStale(queryClient, draft.id);
      }
    },
  });
}

const ORDER_LIST_STALE_MS = 30_000;

/** The Fila do financeiro (S3-14), as stale as the order list. */
export function useFinanceQueueQuery(client: ApiClient) {
  return useQuery({
    queryKey: orderQueryKeys.financeQueue,
    queryFn: ({ signal }) => fetchFinanceQueue(client, signal),
    staleTime: ORDER_LIST_STALE_MS,
    retry: false,
  });
}

export function useOrdersQuery(client: ApiClient, filters: OrderListFilters) {
  return useQuery({
    queryKey: orderQueryKeys.list(filters),
    queryFn: ({ signal }) => fetchOrders(client, filters, signal),
    staleTime: ORDER_LIST_STALE_MS,
    retry: false,
  });
}

/** One order by its id; `null` asks nothing (an id that cannot exist). */
export function useOrderQuery(client: ApiClient, orderId: number | null) {
  return useQuery({
    queryKey: orderQueryKeys.order(orderId ?? 0),
    queryFn: ({ signal }) => fetchOrder(client, orderId ?? 0, signal),
    enabled: orderId !== null,
    retry: false,
  });
}

export function useOrderHistoryQuery(
  client: ApiClient,
  orderId: number | null,
) {
  return useQuery({
    queryKey: orderQueryKeys.history(orderId ?? 0),
    queryFn: ({ signal }) => fetchOrderHistory(client, orderId ?? 0, signal),
    enabled: orderId !== null,
    retry: false,
  });
}

/**
 * An action on the order detail: sending again after an error (S2-11),
 * forwarding to finance, or finance's approval or refusal (S3-14). The answer replaces the cached order and the
 * history and lists are read again; after a conflict or a failure without an
 * answer, the order is read again.
 */
export function useOrderDetailAction(client: ApiClient, orderId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: OrderAction) =>
      runOrderAction(client, orderId, action),
    onSuccess: (updated) => {
      queryClient.setQueryData(orderQueryKeys.order(orderId), updated);
      // The builder of the customer keeps its own copy of the open order.
      queryClient.setQueryData(
        orderQueryKeys.draft(updated.customer.code),
        updated,
      );
      // The copy by id was just replaced by the answer.
      markOrderCopiesStale(queryClient, orderId, { exceptById: true });
    },
    onError: (error) => {
      if (orderMayHaveChanged(error)) {
        markOrderCopiesStale(queryClient, orderId);
      }
    },
  });
}
