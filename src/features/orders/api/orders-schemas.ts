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

/** `GET /api/v1/products/categories` (pta-api `add-product-catalog-categories`, S3-19). */
export const productCategoriesSchema = z.strictObject({
  categories: z.array(
    z.strictObject({
      name: z.string().min(1),
      products: z.number().int().positive(),
    }),
  ),
});

/** RN-12; only RASCUNHO can be edited. The last two come with the finance queue (S3-14). */
export const orderStatusSchema = z.enum([
  "RASCUNHO",
  "BLOQUEADO_CREDITO",
  "ENVIANDO",
  "ENVIADO",
  "ERRO_ENVIO",
  "AGUARDANDO_FINANCEIRO",
  "RECUSADO",
]);

// Read as none when absent: this web may be served before the API that
// answers them (S3-14).
const decisionTextSchema = z.string().nullable().default(null);

const orderIdSchema = z.number().int().positive();
const orderCustomerSchema = z.strictObject({
  code: z.string().min(1),
  legalName: z.string(),
});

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
  id: orderIdSchema,
  status: orderStatusSchema,
  customer: orderCustomerSchema,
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
  /** The seller's justification to finance (S3-14). */
  justification: decisionTextSchema,
  /** Why finance refused the order (S3-14). */
  refusalReason: decisionTextSchema,
});

/** pta-api's `FinanceQueueResponse` (S3-14): the orders waiting, the longest waiting first. */
export const financeQueueSchema = z.strictObject({
  orders: z.array(
    z.strictObject({
      id: orderIdSchema,
      customer: orderCustomerSchema,
      sellerName: z.string(),
      forwardedAt: z.iso.datetime(),
      justification: z.string(),
      totalCents: centsSchema,
      availableCents: centsSchema,
      exceedsByCents: centsSchema,
    }),
  ),
});

/** pta-api's `OrderListResponse` (S2-11): a page of orders, newest first. */
export const orderListSchema = z.strictObject({
  orders: z.array(
    z.strictObject({
      id: orderIdSchema,
      status: orderStatusSchema,
      customer: orderCustomerSchema,
      sellerName: z.string(),
      createdAt: z.iso.datetime(),
      statusChangedAt: z.iso.datetime(),
      erpNumber: z.number().int().positive().nullable(),
      itemCount: z.number().int().nonnegative(),
      totalCents: centsSchema,
    }),
  ),
  total: z.number().int().nonnegative(),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
});

/** pta-api's `OrderHistoryResponse` (S2-11): status changes, oldest first. */
export const orderHistorySchema = z.strictObject({
  history: z.array(
    z.strictObject({
      fromStatus: orderStatusSchema.nullable(),
      toStatus: orderStatusSchema,
      at: z.iso.datetime(),
      by: z.string(),
      message: z.string().nullable(),
    }),
  ),
});

export type Product = z.output<typeof productSchema>;
export type ProductPage = z.output<typeof productPageSchema>;
export type ProductCategory = z.output<
  typeof productCategoriesSchema
>["categories"][number];
export type OrderStatus = z.output<typeof orderStatusSchema>;
export type CreditCheck = z.output<typeof creditCheckSchema>;
/** The customer's open order, a draft while its status is RASCUNHO. */
export type Draft = z.output<typeof orderSchema>;
export type DraftItem = Draft["items"][number];
export type OrderList = z.output<typeof orderListSchema>;
export type ListedOrder = OrderList["orders"][number];
export type OrderHistory = z.output<typeof orderHistorySchema>;
export type OrderHistoryEntry = OrderHistory["history"][number];
export type FinanceQueue = z.output<typeof financeQueueSchema>;
export type QueuedOrder = FinanceQueue["orders"][number];
