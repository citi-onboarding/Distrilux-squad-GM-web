import { Badge } from "@/shared/ui/badge";
import type { BadgeTone } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { DescriptionList } from "@/shared/ui/description-list";

import {
  formatBrl,
  formatCnpj,
  formatSyncTimestamp,
} from "../lib/format-customer";
import type { CustomerProfileData, CustomerStatus } from "../types/customer";
import { ReceivablesSection } from "./receivables-section";

export type CustomerProfileProps = {
  customer: CustomerProfileData;
};

const customerStatusMeta: Record<
  CustomerStatus,
  { label: string; tone: BadgeTone }
> = {
  ACTIVE: { label: "Active", tone: "success" },
  BLOCKED: { label: "Blocked", tone: "danger" },
  INACTIVE: { label: "Inactive", tone: "neutral" },
};

export function CustomerProfile({ customer }: CustomerProfileProps) {
  const statusMeta = customerStatusMeta[customer.status];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-ink-muted text-sm font-medium">Customer profile</p>
          <h1 className="text-ink mt-1 text-2xl font-semibold">
            {customer.tradeName}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
        </div>
      </header>

      <Card title="Identification">
        <DescriptionList
          columns={3}
          items={[
            { label: "Legal name", value: customer.legalName },
            { label: "Customer code", value: customer.code },
            { label: "Tax ID (CNPJ)", value: formatCnpj(customer.cnpj) },
            { label: "Segment", value: customer.segment },
            { label: "Sales representative", value: customer.salesRep },
            {
              label: "Last ERP sync",
              value: formatSyncTimestamp(customer.lastSyncedAt),
            },
          ]}
        />
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Credit summary">
          <DescriptionList
            columns={3}
            items={[
              {
                label: "Credit limit",
                value: formatBrl(customer.creditLimit),
                numeric: true,
              },
              {
                label: "Credit used",
                value: formatBrl(customer.creditUsed),
                numeric: true,
              },
              {
                label: "Credit available",
                value: formatBrl(customer.creditAvailable),
                numeric: true,
              },
            ]}
          />
        </Card>

        <Card title="Contact">
          <DescriptionList
            columns={2}
            items={[
              { label: "Email", value: customer.email },
              { label: "Phone", value: customer.phone },
              { label: "City / State", value: customer.cityState },
            ]}
          />
        </Card>
      </div>

      <ReceivablesSection receivables={customer.receivables} />
    </main>
  );
}
