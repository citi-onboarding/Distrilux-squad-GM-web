import { z } from "zod";

// Integer cents (ADR-0002); a fraction means the contract broke.
const centsSchema = z.number().int();

export const customerSummarySchema = z.strictObject({
  code: z.string().min(1),
  legalName: z.string(),
  cnpj: z.string(),
  city: z.string(),
  state: z.string(),
  sellerName: z.string(),
  status: z.string(),
  availableCents: centsSchema.nullable(),
});

export const customerPageSchema = z.strictObject({
  customers: z.array(customerSummarySchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
});

export const customerProfileSchema = z.strictObject({
  code: z.string().min(1),
  legalName: z.string(),
  cnpj: z.string(),
  city: z.string(),
  state: z.string(),
  segment: z.string(),
  sellerName: z.string(),
  status: z.string(),
  credit: z.strictObject({
    limitCents: centsSchema,
    openCents: centsSchema,
    overdueCents: centsSchema,
    availableCents: centsSchema,
    canOrder: z.boolean(),
    orderBlock: z
      .strictObject({ reason: z.string(), message: z.string() })
      .nullable(),
  }),
  overdueReceivables: z.array(
    z.strictObject({
      number: z.number().int(),
      installment: z.string(),
      dueOn: z.iso.date(),
      daysOverdue: z.number().int().nonnegative(),
      amountCents: centsSchema,
    }),
  ),
  portalOrders: z.array(z.unknown()),
  dataAsOf: z.iso.datetime().nullable(),
});

export type CustomerSummary = z.output<typeof customerSummarySchema>;
export type CustomerPage = z.output<typeof customerPageSchema>;
export type CustomerProfile = z.output<typeof customerProfileSchema>;
