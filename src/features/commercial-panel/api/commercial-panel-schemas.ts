import { z } from "zod";

// Integer cents (ADR-0002); a fraction or a negative amount means the contract broke.
const centsSchema = z.number().int().nonnegative();
const daySchema = z.iso.date();

const periodSchema = z.strictObject({
  from: daySchema,
  to: daySchema,
  invoicedCents: centsSchema,
});

const sellerRowSchema = z.strictObject({
  sellerName: z.string().nullable(),
  currentCents: centsSchema,
  previousCents: centsSchema,
});

const stateRowSchema = z.strictObject({
  state: z.string().nullable(),
  currentCents: centsSchema,
  previousCents: centsSchema,
});

/** `GET /api/v1/indicators/week` (pta-api `add-commercial-panel-indicators`). */
export const panelWeekSchema = z.strictObject({
  currentWeek: periodSchema,
  previousWeek: periodSchema,
  bySeller: z.array(sellerRowSchema),
  byState: z.array(stateRowSchema),
  overdueCustomers: z.number().int().nonnegative(),
  dataAsOf: z.iso.datetime({ offset: true }).nullable(),
});

const overdueCustomerSchema = z.strictObject({
  code: z.string().min(1),
  legalName: z.string().nullable(),
  sellerName: z.string().nullable(),
  state: z.string().nullable(),
  overdueCents: centsSchema,
  overdueReceivables: z.number().int().positive(),
  oldestDueOn: daySchema,
  daysOverdue: z.number().int().nonnegative(),
});

/** `GET /api/v1/indicators/overdue`. */
export const overdueListSchema = z.strictObject({
  customers: z.array(overdueCustomerSchema),
  totalOverdueCents: centsSchema,
  sellers: z.array(z.string()),
  dataAsOf: z.iso.datetime({ offset: true }).nullable(),
});

const monthSchema = z.strictObject({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  historyCents: centsSchema,
  erpCents: centsSchema,
  totalCents: centsSchema,
  partial: z.boolean(),
});

/** `GET /api/v1/indicators/monthly` (pta-api `add-monthly-invoicing-and-load-report`). */
export const monthlyInvoicingSchema = z.strictObject({
  months: z.array(monthSchema),
  dataAsOf: z.iso.datetime({ offset: true }).nullable(),
});

export type PanelWeek = z.infer<typeof panelWeekSchema>;
export type OverdueList = z.infer<typeof overdueListSchema>;
export type OverdueCustomer = OverdueList["customers"][number];
export type MonthlyInvoicing = z.infer<typeof monthlyInvoicingSchema>;
export type InvoicingMonth = MonthlyInvoicing["months"][number];
