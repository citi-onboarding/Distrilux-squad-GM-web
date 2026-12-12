import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import type {
  DocumentDestination,
  DraftRequest,
} from "./document-triage-schemas";
import {
  createDraft,
  discardDocument,
  fetchTriage,
  fetchTriageList,
  fetchTriagePdf,
  forwardDocument,
  uploadDocument,
} from "./document-triage-api";

const TRIAGE_STALE_MS = 30_000;

/** A triage changed: read it and the recent triages again. */
async function refreshTriage(queryClient: QueryClient, id: string) {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: documentTriageQueryKeys.triage(id),
    }),
    queryClient.invalidateQueries({ queryKey: documentTriageQueryKeys.list }),
  ]);
}

export const documentTriageQueryKeys = {
  list: ["document-triage", "list"] as const,
  triage: (id: string) => ["document-triage", "triage", id] as const,
  pdf: (id: string) => ["document-triage", "pdf", id] as const,
};

export function useTriageListQuery(client: ApiClient) {
  return useQuery({
    queryKey: documentTriageQueryKeys.list,
    queryFn: ({ signal }) => fetchTriageList(client, signal),
    staleTime: TRIAGE_STALE_MS,
    retry: false,
  });
}

export function useTriageQuery(client: ApiClient, id: string) {
  return useQuery({
    queryKey: documentTriageQueryKeys.triage(id),
    queryFn: ({ signal }) => fetchTriage(client, id, signal),
    staleTime: TRIAGE_STALE_MS,
    retry: false,
  });
}

export function useTriagePdfQuery(client: ApiClient, id: string) {
  return useQuery({
    queryKey: documentTriageQueryKeys.pdf(id),
    queryFn: ({ signal }) => fetchTriagePdf(client, id, signal),
    staleTime: Infinity,
    retry: false,
  });
}

/** Sends a PDF; the answer is kept as the triage, so its page asks nothing. */
export function useUploadDocumentMutation(client: ApiClient) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadDocument(client, file),
    onSuccess: async (triage) => {
      queryClient.setQueryData(
        documentTriageQueryKeys.triage(triage.id),
        triage,
      );
      await queryClient.invalidateQueries({
        queryKey: documentTriageQueryKeys.list,
      });
    },
  });
}

/** Creates the draft; the triage is read again to show its new status. */
export function useCreateDraftMutation(client: ApiClient, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: DraftRequest) => createDraft(client, id, body),
    onSuccess: async () => {
      await refreshTriage(queryClient, id);
    },
  });
}

/** Forwards the document; the triage and the list are read again. */
export function useForwardMutation(client: ApiClient, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (to: DocumentDestination) => forwardDocument(client, id, to),
    onSuccess: async () => {
      await refreshTriage(queryClient, id);
    },
  });
}

/** Discards the document; the triage and the list are read again. */
export function useDiscardMutation(client: ApiClient, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => discardDocument(client, id),
    onSuccess: async () => {
      await refreshTriage(queryClient, id);
    },
  });
}
