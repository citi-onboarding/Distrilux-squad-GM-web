import { z } from "zod";

import { ERP_SYNC_RESOURCES } from "../types/erp-sync";

const resourceSchema = z.enum(ERP_SYNC_RESOURCES);
const runResultSchema = z.enum(["success", "partial", "failed"]);

export const erpSyncStatusSchema = z.strictObject({
  resources: z.array(
    z.strictObject({
      resource: resourceSchema,
      lastSuccessAt: z.iso.datetime().nullable(),
      stale: z.boolean(),
    }),
  ),
  oldestSuccessAt: z.iso.datetime().nullable(),
  lastRun: z
    .strictObject({
      startedAt: z.iso.datetime(),
      finishedAt: z.iso.datetime(),
      result: runResultSchema,
    })
    .nullable(),
  erpUnavailable: z.boolean(),
});

export const erpSyncRunsResponseSchema = z.strictObject({
  runs: z.array(
    z.strictObject({
      id: z.string().min(1),
      startedAt: z.iso.datetime(),
      finishedAt: z.iso.datetime(),
      result: runResultSchema,
      resources: z.array(
        z.strictObject({
          resource: resourceSchema,
          mode: z.enum(["full", "incremental"]).nullable(),
          ok: z.boolean(),
          read: z.int().nonnegative(),
          changed: z.int().nonnegative(),
          rejected: z.int().nonnegative(),
          // Any string: an error kind added later must not break the screen.
          errorKind: z.string().nullable(),
        }),
      ),
    }),
  ),
});
