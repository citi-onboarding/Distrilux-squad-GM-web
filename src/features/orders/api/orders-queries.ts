import { useRef } from "react";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  addItem,
  changeItem,
  fetchProducts,
  openDraft,
  removeItem,
  type AddItemBody,
} from "./orders-api";
import type { Draft } from "./orders-schemas";

const PRODUCTS_STALE_MS = 60_000;
/** Products are searched from this many characters on. */
export const MIN_PRODUCT_SEARCH_LENGTH = 2;

export const orderQueryKeys = {
  all: ["orders"] as const,
  draft: (customerCode: string) => ["orders", "draft", customerCode] as const,
  products: (q: string) => ["orders", "products", q] as const,
};

// Opening is idempotent on the API (it resumes the open draft), so a query
// fits; no retry and no refetch on focus, since every change returns the draft.
export function draftQueryOptions(client: ApiClient, customerCode: string) {
  return queryOptions({
    queryKey: orderQueryKeys.draft(customerCode),
    queryFn: ({ signal }) => openDraft(client, customerCode, signal),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });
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
