import type { CustomerProfileData } from "../types/customer";

export const sampleCustomer: CustomerProfileData = {
  code: "C-10482",
  tradeName: "Mercado Boa Vista",
  legalName: "Boa Vista Comércio de Alimentos Ltda.",
  cnpj: "12345678000195",
  status: "ACTIVE",
  segment: "Supermercado regional",
  salesRep: "Carla Mendes",
  email: "compras@mercadoboavista.example",
  phone: "(81) 3000-1420",
  cityState: "Recife / PE",
  creditLimit: 50000,
  creditUsed: 32750.5,
  creditAvailable: 17249.5,
  lastSyncedAt: "2026-11-28T00:40:00Z",
  receivables: [
    {
      id: "rec-1",
      documentNumber: "NF-2026-0841",
      dueDate: "2026-11-15T00:00:00",
      amount: 12450,
      status: "OVERDUE",
    },
    {
      id: "rec-2",
      documentNumber: "NF-2026-0912",
      dueDate: "2026-12-10T00:00:00",
      amount: 20300.5,
      status: "OPEN",
    },
    {
      id: "rec-3",
      documentNumber: "NF-2026-0703",
      dueDate: "2026-10-20T00:00:00",
      amount: 8900,
      status: "PAID",
    },
  ],
};
