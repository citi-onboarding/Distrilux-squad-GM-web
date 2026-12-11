import { z } from "zod";

const isoDay = z.iso.date();
const personSchema = z.strictObject({ id: z.string(), nome: z.string() });

export const CONTRACT_SITUATIONS = [
  "on_time",
  "notify_by",
  "notice_overdue",
  "expired",
] as const;

export const contractSchema = z.strictObject({
  id: z.number().int().positive(),
  number: z.string().min(1),
  customer: z.strictObject({ code: z.string().min(1), legalName: z.string() }),
  startDate: isoDay,
  endDate: isoDay,
  noticeDays: z.number().int(),
  autoRenewal: z.boolean(),
  paymentTerms: z.string().nullable(),
  minimumMonthlyVolumeCents: z.number().int().nullable(),
  sourceDocumentId: z.string().min(1),
  noticeDeadline: isoDay,
  situation: z.strictObject({
    kind: z.enum(CONTRACT_SITUATIONS),
    label: z.string().min(1),
  }),
  confirmedBy: personSchema,
  confirmedAt: z.iso.datetime(),
  noticeHandled: z
    .strictObject({ by: personSchema, at: z.iso.datetime() })
    .nullable(),
});
export type Contract = z.output<typeof contractSchema>;

export const contractListSchema = z.strictObject({
  contracts: z.array(contractSchema),
  alerts: z.array(contractSchema),
});
export type ContractList = z.output<typeof contractListSchema>;

function proposedField<T extends z.ZodType>(value: T) {
  return z.object({
    value: value.nullable(),
    excerpt: z.string().nullable(),
    original: value.nullable(),
    reason: z.string().nullable(),
  });
}

const contractProposalSchema = z.object({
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

const customerSchema = z.object({
  code: z.string().min(1),
  legalName: z.string(),
});
export type ContractCustomer = z.output<typeof customerSchema>;

/**
 * The parts of a reopened triage (`GET /api/v1/documents/{id}`) the check
 * uses; the rest of the triage belongs to the document triage screens.
 */
export const contractTriageSchema = z.object({
  id: z.string().min(1),
  fileName: z.string().min(1),
  status: z.object({ kind: z.string(), label: z.string() }),
  customer: z.object({
    status: z.enum(["matched", "candidates", "not_found"]),
    match: customerSchema.nullable(),
  }),
  contract: z
    .object({
      read: z.object({ amendments: z.array(z.unknown()) }),
      proposal: contractProposalSchema,
    })
    .nullable(),
});
export type ContractTriage = z.output<typeof contractTriageSchema>;

/** The sentence a refusal of the API writes for the person. */
export const problemSchema = z.object({ detail: z.string() });

export type ContractRegistration = {
  documentId: string;
  number: string;
  customerCode: string;
  startDate: string;
  endDate: string;
  noticeDays: number;
  autoRenewal: boolean;
  paymentTerms: string | null;
  minimumMonthlyVolumeCents: number | null;
};
