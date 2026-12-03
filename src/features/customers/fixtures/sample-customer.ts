import type { CustomerProfileData } from "../types/customer";

export const sampleCustomer: CustomerProfileData = {
  code: "C0042",
  tradeName: "Mercado Boa Vista",
  legalName: "Boa Vista Comércio de Alimentos Ltda.",
  cnpj: "12345678000195",
  status: "ACTIVE",
  segment: "Supermercado regional",
  salesRep: "Carla Mendes",
  email: "compras@mercadoboavista.example",
  phone: "(81) 3000-1420",
  cityState: "Recife / PE",
  creditLimitCents: 5000000,
  creditUsedCents: 3275050,
  creditAvailableCents: 1724950,
  lastSyncedAt: "2026-11-28T00:40:00Z",
  receivables: [
    {
      id: "rec-1",
      documentNumber: "NF-2026-0841",
      dueDate: "2026-11-15T00:00:00",
      amountCents: 1245000,
      status: "OVERDUE",
    },
    {
      id: "rec-2",
      documentNumber: "NF-2026-0912",
      dueDate: "2026-12-10T00:00:00",
      amountCents: 2030050,
      status: "OPEN",
    },
    {
      id: "rec-3",
      documentNumber: "NF-2026-0703",
      dueDate: "2026-10-20T00:00:00",
      amountCents: 890000,
      status: "PAID",
    },
  ],
};
