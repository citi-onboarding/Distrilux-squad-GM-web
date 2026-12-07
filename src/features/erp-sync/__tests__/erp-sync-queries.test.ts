import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";

import {
  erpSyncRunsQueryOptions,
  erpSyncStatusQueryOptions,
} from "../api/erp-sync-queries";

const client = createApiClient({
  baseUrl: "http://localhost:3001",
  credentials: "include",
});

// pta-api ADR-0001: every authenticated request extends the session, so a
// refresh timer would keep an idle session alive.
describe.each([
  ["status", erpSyncStatusQueryOptions(client)],
  ["runs", erpSyncRunsQueryOptions(client)],
])("ERP sync %s query", (_name, options) => {
  it("has no refresh timer", () => {
    expect(options.refetchInterval).toBeUndefined();
  });

  it("refreshes when a screen opens or the tab regains focus, at most once a minute", () => {
    expect(options.refetchOnMount).toBe(true);
    expect(options.refetchOnWindowFocus).toBe(true);
    expect(options.staleTime).toBe(60_000);
  });
});
