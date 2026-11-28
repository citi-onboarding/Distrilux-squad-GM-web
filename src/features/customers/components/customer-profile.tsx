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
  ACTIVE: { label: "Ativo", tone: "success" },
  BLOCKED: { label: "Bloqueado", tone: "danger" },
  INACTIVE: { label: "Inativo", tone: "neutral" },
};

export function CustomerProfile({ customer }: CustomerProfileProps) {
  const statusMeta = customerStatusMeta[customer.status];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-ink-muted text-sm font-medium">Ficha do cliente</p>
          <h1 className="text-ink mt-1 text-2xl font-semibold">
            {customer.tradeName}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
        </div>
      </header>

      <Card title="Identificação">
        <DescriptionList
          columns={3}
          items={[
            { label: "Razão social", value: customer.legalName },
            { label: "Código do cliente", value: customer.code },
            { label: "CNPJ", value: formatCnpj(customer.cnpj) },
            { label: "Segmento", value: customer.segment },
            { label: "Vendedor responsável", value: customer.salesRep },
            {
              label: "Última sincronização",
              value: formatSyncTimestamp(customer.lastSyncedAt),
            },
          ]}
        />
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Resumo de crédito">
          <DescriptionList
            columns={3}
            items={[
              {
                label: "Limite de crédito",
                value: formatBrl(customer.creditLimit),
                numeric: true,
              },
              {
                label: "Crédito utilizado",
                value: formatBrl(customer.creditUsed),
                numeric: true,
              },
              {
                label: "Crédito disponível",
                value: formatBrl(customer.creditAvailable),
                numeric: true,
              },
            ]}
          />
        </Card>

        <Card title="Contato">
          <DescriptionList
            columns={2}
            items={[
              { label: "E-mail", value: customer.email },
              { label: "Telefone", value: customer.phone },
              { label: "Cidade / UF", value: customer.cityState },
            ]}
          />
        </Card>
      </div>

      <ReceivablesSection receivables={customer.receivables} />
    </main>
  );
}
