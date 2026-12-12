import { z } from "zod";

/** Shapes of `pta-api` (`add-document-triage-list`), checked at the boundary. */
export const DOCUMENT_KINDS = [
  "order",
  "contract",
  "other",
  "illegible",
] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export const DOCUMENT_DESTINATIONS = ["FINANCEIRO", "GERENTE"] as const;
export type DocumentDestination = (typeof DOCUMENT_DESTINATIONS)[number];

export const triageStatusSchema = z.strictObject({
  kind: z.enum([
    "draft_created",
    "contract_registered",
    "forwarded",
    "illegible",
    "waiting",
    "discarded",
  ]),
  label: z.string().min(1),
  /** Only on a discarded document (S3-18): when, and who by name. */
  discardedAt: z.iso.datetime().optional(),
  discardedBy: z.string().nullable().optional(),
});
export type TriageStatus = z.output<typeof triageStatusSchema>;

const catalogProductSchema = z.strictObject({
  code: z.string().min(1),
  description: z.string(),
  unit: z.string(),
});

const orderItemSchema = z.strictObject({
  description: z.string(),
  productCode: z.string().nullable(),
  catalogCode: z.string().nullable(),
  quantity: z.number().nullable(),
  unit: z.string().nullable(),
  match: z.strictObject({
    status: z.enum(["matched", "review", "no_match"]),
    product: catalogProductSchema.nullable(),
    proposedQuantity: z.number().int().positive().nullable(),
    reasons: z.array(z.string()),
  }),
});
export type TriageOrderItem = z.output<typeof orderItemSchema>;

const draftLineSchema = z.strictObject({
  productCode: z.string().min(1),
  description: z.string(),
  unit: z.string(),
  quantity: z.number().int().positive().nullable(),
  needsReview: z.boolean(),
  sourceLines: z.array(z.number().int().positive()).min(1),
});
export type TriageDraftLine = z.output<typeof draftLineSchema>;

export const triageCustomerSchema = z.strictObject({
  code: z.string().min(1),
  legalName: z.string(),
  cnpj: z.string(),
  city: z.string(),
  state: z.string(),
  sellerName: z.string(),
});
export type TriageCustomer = z.output<typeof triageCustomerSchema>;

const stepSchema = z.strictObject({
  position: z.number().int().positive(),
  tool: z.string().min(1),
  input: z.record(z.string(), z.unknown()),
  resultSummary: z.string(),
});
export type TriageStep = z.output<typeof stepSchema>;

const isoDay = z.iso.date();

function proposedField<T extends z.ZodType>(value: T) {
  return z.strictObject({
    value: value.nullable(),
    excerpt: z.string().nullable(),
    original: value.nullable(),
    reason: z.string().nullable(),
  });
}

/** The registration the server proposes; the S3-08 screen checks it. */
const contractProposalSchema = z.strictObject({
  number: proposedField(z.string()),
  customerCode: proposedField(z.string()),
  startDate: proposedField(isoDay),
  endDate: proposedField(isoDay),
  noticeDays: proposedField(z.number().int()),
  autoRenewal: proposedField(z.boolean()),
  paymentTerms: proposedField(z.string()),
  minimumMonthlyVolumeCents: proposedField(z.number().int()),
  noticeDeadline: isoDay.nullable(),
});
export type ContractProposal = z.output<typeof contractProposalSchema>;

const contractSchema = z.strictObject({
  // What the AI read, with its excerpts, is shown by the S3-08 screen.
  read: z.record(z.string(), z.unknown()),
  proposal: contractProposalSchema,
});

export const triageSchema = z.strictObject({
  id: z.string().min(1),
  fileName: z.string().min(1),
  sizeBytes: z.number().int().positive(),
  uploadedAt: z.iso.datetime(),
  kind: z.enum(DOCUMENT_KINDS),
  reason: z.string(),
  printed: z.strictObject({
    cnpj: z.string().nullable(),
    customerName: z.string().nullable(),
  }),
  order: z
    .strictObject({
      items: z.array(orderItemSchema),
      draft: z.array(draftLineSchema),
    })
    .nullable(),
  contract: contractSchema.nullable(),
  summary: z.array(z.string()),
  suggestedDestination: z.enum(DOCUMENT_DESTINATIONS).nullable(),
  status: triageStatusSchema,
  alerts: z.array(z.string()),
  customer: z.strictObject({
    status: z.enum(["matched", "candidates", "not_found"]),
    match: triageCustomerSchema.nullable(),
    candidates: z.array(triageCustomerSchema),
  }),
  steps: z.array(stepSchema),
});
export type Triage = z.output<typeof triageSchema>;

export const draftResultSchema = z.strictObject({
  documentId: z.string().min(1),
  order: z.strictObject({
    id: z.number().int().positive(),
    status: z.string().min(1),
    created: z.boolean(),
    lines: z.array(
      z.strictObject({
        productCode: z.string().min(1),
        quantity: z.number().int().positive(),
      }),
    ),
  }),
});
export type DraftResult = z.output<typeof draftResultSchema>;

export type DraftRequest = {
  customerCode: string;
  mode?: "add" | "replace";
  lines: { productCode: string; quantity: number }[];
};

export const triageListSchema = z.strictObject({
  documents: z.array(
    z.strictObject({
      id: z.string().min(1),
      fileName: z.string().min(1),
      uploadedAt: z.iso.datetime(),
      uploadedBy: z.strictObject({ id: z.string(), nome: z.string() }),
      kind: z.enum(DOCUMENT_KINDS),
      customer: z
        .strictObject({ code: z.string().min(1), legalName: z.string() })
        .nullable(),
      status: triageStatusSchema,
    }),
  ),
});
export type ListedTriage = z.output<
  typeof triageListSchema
>["documents"][number];

export const forwardResultSchema = z.strictObject({
  id: z.string().min(1),
  status: triageStatusSchema,
});
export type ForwardResult = z.output<typeof forwardResultSchema>;

export const discardResultSchema = z.strictObject({
  id: z.string().min(1),
  status: triageStatusSchema,
});
export type DiscardResult = z.output<typeof discardResultSchema>;

/** A refusal of the API (RFC 9457): only the sentence written for the person. */
export const problemSchema = z.object({ detail: z.string() });

const conflictOrderSchema = z.object({
  id: z.number().int(),
  status: z.string().optional(),
});

/** A `409` of the draft: the customer's open order, or the document's draft. */
export const draftConflictSchema = z.object({
  openOrder: conflictOrderSchema.nullish(),
  draftOrder: conflictOrderSchema.nullish(),
});
