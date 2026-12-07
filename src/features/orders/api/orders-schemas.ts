import { z } from "zod";

// Integer cents (ADR-0002); a fraction means the contract broke.
const centsSchema = z.number().int();

export const productSchema = z.strictObject({
  code: z.string().min(1),
  description: z.string(),
  unit: z.string(),
  listPriceCents: centsSchema,
  metersPerRoll: z.number().int().positive().nullable(),
});

export const productPageSchema = z.strictObject({
  products: z.array(productSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
});

/** RN-12; only RASCUNHO can be edited. */
export const orderStatusSchema = z.enum([
  "RASCUNHO",
  "BLOQUEADO_CREDITO",
  "ENVIANDO",
  "ENVIADO",
  "ERRO_ENVIO",
]);

/** The ERP's current credit figures that blocked an order (S2-09). */
export const creditCheckSchema = z.strictObject({
  limitCents: centsSchema,
  openCents: centsSchema,
  overdueCents: centsSchema,
  availableCents: centsSchema,
  totalCents: centsSchema,
  exceedsByCents: centsSchema,
});

/** pta-api's `OrderResponse`: the order in any status. */
export const orderSchema = z.strictObject({
  id: z.number().int().positive(),
  status: orderStatusSchema,
  customer: z.strictObject({ code: z.string().min(1), legalName: z.string() }),
  items: z.array(
    z.strictObject({
      productCode: z.string().min(1),
      description: z.string(),
      unit: z.string(),
      unitPriceCents: centsSchema,
      quantity: z.number().int().min(1),
      subtotalCents: centsSchema,
      metersPerRoll: z.number().int().positive().nullable(),
      active: z.boolean(),
    }),
  ),
  itemCount: z.number().int().nonnegative(),
  maxItems: z.number().int().positive(),
  totalCents: centsSchema,
  credit: z.strictObject({
    availableCents: centsSchema,
    availableAfterCents: centsSchema,
    exceedsByCents: centsSchema,
    canOrder: z.boolean(),
    orderBlock: z
      .strictObject({ reason: z.string(), message: z.string() })
      .nullable(),
  }),
  savedAt: z.iso.datetime(),
  conversion: z
    .strictObject({
      productCode: z.string(),
      meters: z.number().int(),
      rolls: z.number().int(),
      metersInRolls: z.number().int(),
      notice: z.string(),
    })
    .nullable(),
  erpNumber: z.number().int().positive().nullable(),
  message: z.string().nullable(),
  creditCheck: creditCheckSchema.nullable(),
});

export type Product = z.output<typeof productSchema>;
export type ProductPage = z.output<typeof productPageSchema>;
export type OrderStatus = z.output<typeof orderStatusSchema>;
export type CreditCheck = z.output<typeof creditCheckSchema>;
/** The customer's open order, a draft while its status is RASCUNHO. */
export type Draft = z.output<typeof orderSchema>;
export type DraftItem = Draft["items"][number];
