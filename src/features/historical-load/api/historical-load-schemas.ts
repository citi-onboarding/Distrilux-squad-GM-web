import { z } from "zod";

const countSchema = z.number().int().nonnegative();

const problemSchema = z.strictObject({
  rule: z.string().min(1),
  kind: z.enum(["corrected", "discarded", "pending"]),
  rows: z.number().int().positive(),
});

const pendingRowSchema = z.strictObject({
  rowNumber: z.number().int().positive(),
  original: z.array(
    z.strictObject({ column: z.string(), value: z.string().nullable() }),
  ),
  reasons: z.array(z.strictObject({ rule: z.string(), reason: z.string() })),
});

const loadFileSchema = z.strictObject({
  file: z.enum(["customers", "orders", "receivables"]),
  fileName: z.string().min(1),
  read: countSchema,
  loaded: countSchema,
  corrected: countSchema,
  discarded: countSchema,
  pending: countSchema,
  problems: z.array(problemSchema),
  pendingRows: z.array(pendingRowSchema),
});

/** `GET /api/v1/historical-load/runs/latest` (pta-api `add-monthly-invoicing-and-load-report`). */
export const latestHistoricalLoadSchema = z.strictObject({
  run: z
    .strictObject({
      startedAt: z.iso.datetime({ offset: true }),
      finishedAt: z.iso.datetime({ offset: true }),
      result: z.enum(["success", "failed"]),
      files: z.array(loadFileSchema),
    })
    .nullable(),
});

export type LatestHistoricalLoad = z.infer<typeof latestHistoricalLoadSchema>;
export type LoadRun = NonNullable<LatestHistoricalLoad["run"]>;
export type LoadFile = LoadRun["files"][number];
export type LoadProblemKind = LoadFile["problems"][number]["kind"];
export type PendingLoadRow = LoadFile["pendingRows"][number];
