export type CustomerStatus = "ACTIVE" | "BLOCKED" | "INACTIVE";

export type ReceivableStatus = "OPEN" | "OVERDUE" | "PAID";

export type Receivable = {
  id: string;
  documentNumber: string;
  dueDate: string;
  amountCents: number;
  status: ReceivableStatus;
};

export type CustomerProfileData = {
  code: string;
  tradeName: string;
  legalName: string;
  cnpj: string;
  status: CustomerStatus;
  segment: string;
  salesRep: string;
  email: string;
  phone: string;
  cityState: string;
  creditLimitCents: number;
  creditUsedCents: number;
  creditAvailableCents: number;
  lastSyncedAt: string;
  receivables: readonly Receivable[];
};
