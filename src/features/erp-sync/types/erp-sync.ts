export const ERP_SYNC_RESOURCES = [
  "customers",
  "products",
  "receivables",
] as const;

export type ErpSyncResource = (typeof ERP_SYNC_RESOURCES)[number];

export type ErpSyncRunResult = "success" | "partial" | "failed";

export type ErpSyncMode = "full" | "incremental";

export type ErpSyncResourceStatus = {
  resource: ErpSyncResource;
  /** Absolute ISO time of the last successful synchronization, or null. */
  lastSuccessAt: string | null;
  /** True when never synchronized or more than one hour old. */
  stale: boolean;
};

export type ErpSyncStatus = {
  resources: ErpSyncResourceStatus[];
  oldestSuccessAt: string | null;
  lastRun: {
    startedAt: string;
    finishedAt: string;
    result: ErpSyncRunResult;
  } | null;
  /** True only when the last run failed for every resource. */
  erpUnavailable: boolean;
};

export type ErpSyncRunResource = {
  resource: ErpSyncResource;
  mode: ErpSyncMode | null;
  ok: boolean;
  read: number;
  changed: number;
  rejected: number;
  errorKind: string | null;
};

export type ErpSyncRun = {
  id: string;
  startedAt: string;
  finishedAt: string;
  result: ErpSyncRunResult;
  resources: ErpSyncRunResource[];
};
