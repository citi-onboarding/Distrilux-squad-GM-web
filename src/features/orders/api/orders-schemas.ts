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

export const draftSchema = z.strictObject({
  id: z.number().int().positive(),
  status: z.literal("RASCUNHO"),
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
});

export type Product = z.output<typeof productSchema>;
export type ProductPage = z.output<typeof productPageSchema>;
export type Draft = z.output<typeof draftSchema>;
export type DraftItem = Draft["items"][number];
