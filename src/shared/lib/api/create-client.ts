import { z } from "zod";

import { ApiContractError, ApiError } from "./errors";

const DEFAULT_TIMEOUT_MS = 10_000;

type QueryValue = string | number | boolean;

export type ApiClientConfig = {
  baseUrl: string;
  timeoutMs?: number;
  credentials?: RequestCredentials;
  getAuthHeaders?: () => HeadersInit | Promise<HeadersInit>;
  onUnauthorized?: (response: Response) => void | Promise<void>;
  fetch?: typeof globalThis.fetch;
};

export type RequestOptions<TSchema extends z.ZodType> = Omit<
  RequestInit,
  "body" | "credentials" | "signal"
> & {
  schema: TSchema;
  body?: unknown;
  params?: Record<
    string,
    QueryValue | readonly QueryValue[] | null | undefined
  >;
  signal?: AbortSignal;
  timeoutMs?: number;
};

export type BlobRequestOptions = {
  signal?: AbortSignal;
  timeoutMs?: number;
  /** What the caller accepts; `application/pdf` by default. */
  accept?: string;
};

export type ApiClient = {
  request<TSchema extends z.ZodType>(
    path: string,
    options: RequestOptions<TSchema>,
  ): Promise<z.output<TSchema>>;
  /** A binary answer (a PDF), with the same session and error handling. */
  requestBlob(path: string, options?: BlobRequestOptions): Promise<Blob>;
};

/** A file goes as is; anything else is JSON. */
function isBinary(body: unknown): body is Blob | ArrayBuffer {
  return body instanceof Blob || body instanceof ArrayBuffer;
}

function createUrl(
  baseUrl: URL,
  path: string,
  params: RequestOptions<z.ZodType>["params"],
) {
  if (!path || path.startsWith("//") || /^[a-z][a-z\d+.-]*:/i.test(path)) {
    throw new TypeError("API request paths must be relative URLs.");
  }

  const url = new URL(path.replace(/^\/+/, ""), baseUrl);

  for (const [key, rawValue] of Object.entries(params ?? {})) {
    const values = Array.isArray(rawValue) ? rawValue : [rawValue];

    for (const value of values) {
      if (value !== null && value !== undefined) {
        url.searchParams.append(key, String(value));
      }
    }
  }

  return url;
}

async function readResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function errorMessage(response: Response, body: unknown): string {
  if (
    body &&
    typeof body === "object" &&
    "message" in body &&
    typeof body.message === "string"
  ) {
    return body.message;
  }

  return (
    response.statusText || `API request failed with status ${response.status}.`
  );
}

function createRequestSignal(
  signal: AbortSignal | undefined,
  timeoutMs: number,
) {
  const controller = new AbortController();
  const abortFromCaller = () => controller.abort(signal?.reason);
  const timeout = setTimeout(
    () =>
      controller.abort(
        new DOMException(
          `API request timed out after ${timeoutMs} milliseconds.`,
          "TimeoutError",
        ),
      ),
    timeoutMs,
  );

  if (signal?.aborted) {
    abortFromCaller();
  } else {
    signal?.addEventListener("abort", abortFromCaller, { once: true });
  }

  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abortFromCaller);
    },
  };
}

export function createApiClient(config: ApiClientConfig): ApiClient {
  const baseUrl = new URL(
    config.baseUrl.endsWith("/") ? config.baseUrl : `${config.baseUrl}/`,
  );
  const fetchImplementation = config.fetch ?? globalThis.fetch.bind(globalThis);

  async function send(
    url: URL,
    init: RequestInit,
    signal: AbortSignal | undefined,
    timeoutMs: number,
  ): Promise<Response> {
    const requestSignal = createRequestSignal(signal, timeoutMs);
    try {
      return await fetchImplementation(url, {
        ...init,
        credentials: config.credentials ?? "same-origin",
        signal: requestSignal.signal,
      });
    } finally {
      requestSignal.cleanup();
    }
  }

  /** Runs the unauthorized hook and throws ApiError for a refused answer. */
  async function refuse(url: URL, response: Response): Promise<void> {
    const unauthorizedResponse =
      response.status === 401 ? response.clone() : null;
    const responseBody = await readResponseBody(response);
    let unauthorizedCause: unknown;

    if (unauthorizedResponse && config.onUnauthorized) {
      try {
        await config.onUnauthorized(unauthorizedResponse);
      } catch (error) {
        unauthorizedCause = error;
      }
    }

    throw new ApiError(errorMessage(response, responseBody), {
      status: response.status,
      url: url.toString(),
      body: responseBody,
      cause: unauthorizedCause,
    });
  }

  async function headersFor(requestHeaders?: HeadersInit): Promise<Headers> {
    const headers = new Headers(await config.getAuthHeaders?.());
    new Headers(requestHeaders).forEach((value, key) =>
      headers.set(key, value),
    );
    return headers;
  }

  return {
    async request<TSchema extends z.ZodType>(
      path: string,
      options: RequestOptions<TSchema>,
    ): Promise<z.output<TSchema>> {
      const {
        schema,
        body,
        params,
        signal,
        timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS,
        headers: requestHeaders,
        ...requestInit
      } = options;
      const url = createUrl(baseUrl, path, params);
      const headers = await headersFor(requestHeaders);

      if (!headers.has("Accept")) {
        headers.set("Accept", "application/json");
      }

      if (body !== undefined && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }

      const response = await send(
        url,
        {
          ...requestInit,
          headers,
          body:
            body === undefined
              ? undefined
              : isBinary(body)
                ? body
                : JSON.stringify(body),
        },
        signal,
        timeoutMs,
      );

      if (!response.ok) {
        await refuse(url, response);
      }

      const responseBody = await readResponseBody(response);
      const parsedBody = schema.safeParse(responseBody);

      if (!parsedBody.success) {
        throw new ApiContractError("API response did not match its contract.", {
          status: response.status,
          url: url.toString(),
          body: responseBody,
          issues: parsedBody.error.issues,
        });
      }

      return parsedBody.data;
    },

    async requestBlob(path, options = {}) {
      const url = createUrl(baseUrl, path, undefined);
      const headers = await headersFor();
      headers.set("Accept", options.accept ?? "application/pdf");

      const response = await send(
        url,
        { method: "GET", headers },
        options.signal,
        options.timeoutMs ?? config.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      );

      if (!response.ok) {
        await refuse(url, response);
      }

      return response.blob();
    },
  };
}
