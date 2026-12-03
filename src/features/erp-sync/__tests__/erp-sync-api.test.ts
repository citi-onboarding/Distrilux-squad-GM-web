import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { fetchErpSyncRuns, fetchErpSyncStatus } from "../api/erp-sync-api";

const API_BASE_URL = "http://localhost:3001";

const STATUS = {
  resources: [
    {
      resource: "customers",
      lastSuccessAt: "2026-11-30T14:50:00.000Z",
      stale: false,
    },
    {
      resource: "products",
      lastSuccessAt: "2026-11-30T14:55:00.000Z",
      stale: false,
    },
    { resource: "receivables", lastSuccessAt: null, stale: true },
  ],
  oldestSuccessAt: null,
  lastRun: {
    startedAt: "2026-11-30T14:45:00.000Z",
    finishedAt: "2026-11-30T14:45:20.000Z",
    result: "partial",
  },
  erpUnavailable: false,
};

const RUN = {
  id: "run-1",
  startedAt: "2026-11-30T14:45:00.000Z",
  finishedAt: "2026-11-30T14:45:20.000Z",
  result: "partial",
  resources: [
    {
      resource: "customers",
      mode: "full",
      ok: true,
      read: 140,
      changed: 2,
      rejected: 1,
      errorKind: null,
    },
    {
      resource: "products",
      mode: null,
      ok: true,
      read: 30,
      changed: 0,
      rejected: 0,
      errorKind: null,
    },
    {
      resource: "receivables",
      mode: "incremental",
      ok: false,
      read: 0,
      changed: 0,
      rejected: 0,
      errorKind: "unavailable",
    },
  ],
};

function client() {
  return createApiClient({ baseUrl: API_BASE_URL, credentials: "include" });
}

describe("ERP sync API", () => {
  it("fetches and validates the synchronization status", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
        HttpResponse.json(STATUS),
      ),
    );

    await expect(fetchErpSyncStatus(client())).resolves.toEqual(STATUS);
  });

  it("rejects a status that does not match the contract", async () => {
    const withoutFlag: Partial<typeof STATUS> = { ...STATUS };
    delete withoutFlag.erpUnavailable;
    server.use(
      http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
        HttpResponse.json(withoutFlag),
      ),
    );

    await expect(fetchErpSyncStatus(client())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("fetches today's runs and returns the list", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
        HttpResponse.json({ runs: [RUN] }),
      ),
    );

    await expect(fetchErpSyncRuns(client())).resolves.toEqual([RUN]);
  });

  it("accepts an error kind it does not know", async () => {
    const newKind = {
      ...RUN,
      resources: RUN.resources.map((r) =>
        r.resource === "receivables" ? { ...r, errorKind: "brand-new" } : r,
      ),
    };
    server.use(
      http.get(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
        HttpResponse.json({ runs: [newKind] }),
      ),
    );

    await expect(fetchErpSyncRuns(client())).resolves.toEqual([newKind]);
  });

  it("propagates a 403 from the runs route", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
        HttpResponse.json(
          { status: 403, title: "Forbidden", detail: "Acesso negado." },
          { status: 403 },
        ),
      ),
    );

    const error: unknown = await fetchErpSyncRuns(client()).catch(
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(403);
  });
});
