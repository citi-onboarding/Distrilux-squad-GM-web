import { z } from "zod";

// Integer cents (ADR-0002); a fraction means the contract broke.
const centsSchema = z.number().int();
const instantSchema = z.iso.datetime({ offset: true });

export const riskBandSchema = z.enum(["ALTO", "MEDIO", "BAIXO"]);
export const callResultSchema = z.enum([
  "CONVERSOU",
  "NAO_ATENDEU",
  "PEDIU_RETORNO",
]);

const validationSchema = z.strictObject({
  cutoff: z.iso.date(),
  end: z.iso.date(),
  evaluated: z.number().int().nonnegative(),
  stopped: z.number().int().nonnegative(),
  flaggedInTime: z.number().int().nonnegative(),
  flaggedWithLeadTime: z.number().int().nonnegative().nullable(),
  missed: z.number().int().nonnegative(),
  falseAlarms: z.number().int().nonnegative(),
  simpleRuleFlagged: z.number().int().nonnegative().nullable(),
  simpleRuleFalseAlarms: z.number().int().nonnegative().nullable(),
});

const riskCardSchema = z.strictObject({
  band: riskBandSchema,
  score: z.number(),
  reason: z.string().min(1),
  lastPurchaseOn: z.iso.date(),
  revenue12mCents: centsSchema,
});

const lastCallSchema = z.strictObject({
  calledAt: instantSchema,
  calledBy: z.string(),
  result: callResultSchema,
});

/** `GET /api/v1/risk` (pta-api `add-customer-risk-and-calls`). */
export const riskListSchema = z.strictObject({
  calculation: z.strictObject({
    calculatedAt: instantSchema.nullable(),
    validation: validationSchema.nullable(),
  }),
  customers: z.array(
    riskCardSchema.extend({
      code: z.string().min(1),
      legalName: z.string(),
      sellerName: z.string(),
      segment: z.string(),
      lastCall: lastCallSchema.nullable(),
    }),
  ),
  sellers: z.array(z.string()),
  segments: z.array(z.string()),
});

/** The numbers of the calculation (pta-api `add-customer-risk-factors`, S3-21). */
const riskFactorsSchema = z.strictObject({
  daysWithoutBuying: z.number().int().nonnegative(),
  averageIntervalDays: z.number().nonnegative().nullable(),
  purchases12m: z.number().int().nonnegative(),
  revenueLast3mCents: centsSchema,
  revenuePrevious3mCents: centsSchema,
  revenueDrop: z.number().min(0).max(1),
});

/**
 * `GET /api/v1/customers/{code}/risk`. `factors` is optional so this web works
 * with an API that does not answer it yet (deploy order of S3-21).
 */
export const customerRiskSchema = z.strictObject({
  risk: riskCardSchema
    .extend({ factors: riskFactorsSchema.optional() })
    .nullable(),
  calculatedAt: instantSchema.nullable(),
});

export const customerCallSchema = z.strictObject({
  id: z.number().int().positive(),
  calledAt: instantSchema,
  calledBy: z.string(),
  result: callResultSchema,
  note: z.string().nullable(),
});

/** `GET /api/v1/customers/{code}/calls`. */
export const customerCallsSchema = z.strictObject({
  calls: z.array(customerCallSchema),
});

export type RiskBand = z.infer<typeof riskBandSchema>;
export type CallResult = z.infer<typeof callResultSchema>;
export type RiskList = z.infer<typeof riskListSchema>;
export type RiskListRow = RiskList["customers"][number];
export type RiskValidation = NonNullable<RiskList["calculation"]["validation"]>;
export type CustomerRisk = z.infer<typeof customerRiskSchema>;
export type RiskFactors = z.infer<typeof riskFactorsSchema>;
export type CustomerCall = z.infer<typeof customerCallSchema>;
