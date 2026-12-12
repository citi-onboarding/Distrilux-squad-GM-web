import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  discardResultSchema,
  draftResultSchema,
  forwardResultSchema,
  triageListSchema,
  triageSchema,
  type DiscardResult,
  type DraftRequest,
  type DocumentDestination,
  type DraftResult,
  type ForwardResult,
  type ListedTriage,
  type Triage,
} from "./document-triage-schemas";

/** The AI reads the PDF: the upload may take tens of seconds. */
const UPLOAD_TIMEOUT_MS = 120_000;

function documentPath(id: string, rest = "") {
  return `/api/v1/documents/${encodeURIComponent(id)}${rest}`;
}

export async function uploadDocument(
  client: ApiClient,
  file: File,
): Promise<Triage> {
  return client.request("/api/v1/documents", {
    method: "POST",
    schema: triageSchema,
    // The bytes, not the File: every fetch implementation sends them as is.
    body: await file.arrayBuffer(),
    headers: {
      "Content-Type": "application/pdf",
      "X-File-Name": encodeURIComponent(file.name),
    },
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}

export async function fetchTriage(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<Triage> {
  return client.request(documentPath(id), {
    method: "GET",
    schema: triageSchema,
    signal,
  });
}

export async function fetchTriagePdf(
  client: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<Blob> {
  return client.requestBlob(documentPath(id, "/content"), { signal });
}

/** Turns the reviewed order into a draft, only on the person's confirmation. */
export async function createDraft(
  client: ApiClient,
  id: string,
  body: DraftRequest,
): Promise<DraftResult> {
  return client.request(documentPath(id, "/draft"), {
    method: "POST",
    schema: draftResultSchema,
    body,
  });
}

/** The 50 most recent triages: a seller's own, every one for a manager. */
export async function fetchTriageList(
  client: ApiClient,
  signal?: AbortSignal,
): Promise<ListedTriage[]> {
  const answer = await client.request("/api/v1/documents", {
    method: "GET",
    schema: triageListSchema,
    signal,
  });
  return answer.documents;
}

/** Forwards an other document or a contract; a new forward replaces it. */
export async function forwardDocument(
  client: ApiClient,
  id: string,
  to: DocumentDestination,
): Promise<ForwardResult> {
  return client.request(documentPath(id, "/forward"), {
    method: "POST",
    schema: forwardResultSchema,
    body: { to },
  });
}

/** Discards a document nobody will use; it leaves the list (S3-18). */
export async function discardDocument(
  client: ApiClient,
  id: string,
): Promise<DiscardResult> {
  return client.request(documentPath(id, "/discard"), {
    method: "POST",
    schema: discardResultSchema,
  });
}
