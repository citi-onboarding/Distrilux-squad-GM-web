import { Badge } from "@/shared/ui/badge";
import type { BadgeTone } from "@/shared/ui/badge";
import { Banner } from "@/shared/ui/banner";
import { Card } from "@/shared/ui/card";
import { DescriptionList } from "@/shared/ui/description-list";
import { PageHeader } from "@/shared/ui/page-header";
import { ProgressBar } from "@/shared/ui/progress-bar";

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
  const utilizationRatio =
    customer.creditLimitCents > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (customer.creditUsedCents / customer.creditLimitCents) * 100,
          ),
        )
      : 0;
  const isCreditNegative = customer.creditAvailableCents < 0;
  const isCreditTight = utilizationRatio >= 90 || isCreditNegative;

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-6">
      <PageHeader
        kicker="Ficha do cliente"
        title={customer.tradeName}
        badge={<Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-6">
          <Card title="Identificação" titleStyle="kicker">
            <DescriptionList
              columns={3}
              items={[
                { label: "Razão social", value: customer.legalName },
                {
                  label: "Código do cliente",
                  value: customer.code,
                  mono: true,
                },
                {
                  label: "CNPJ",
                  value: formatCnpj(customer.cnpj),
                  mono: true,
                },
                { label: "Segmento", value: customer.segment },
                { label: "Vendedor responsável", value: customer.salesRep },
                {
                  label: "Última sincronização",
                  value: formatSyncTimestamp(customer.lastSyncedAt),
                  mono: true,
                },
              ]}
            />
          </Card>

          <Card title="Contato" titleStyle="kicker">
            <DescriptionList
              columns={3}
              items={[
                { label: "E-mail", value: customer.email },
                { label: "Telefone", value: customer.phone },
                { label: "Cidade / UF", value: customer.cityState },
              ]}
            />
          </Card>

          <ReceivablesSection receivables={customer.receivables} />
        </div>

        <aside className="grid gap-3">
          <Card
            title="Resumo de crédito"
            titleStyle="kicker"
            variant="elevated"
          >
            <p className="text-ink-muted text-[13px] font-semibold">
              Limite disponível imediato
            </p>
            <p
              aria-hidden="true"
              className={`font-display mt-1 text-[40px] leading-none font-bold tracking-[-0.01em] tabular-nums ${
                isCreditNegative ? "text-danger" : "text-ink-strong"
              }`}
            >
              {formatBrl(customer.creditAvailableCents)}
            </p>

            <div className="my-4">
              <ProgressBar
                value={utilizationRatio}
                max={100}
                label="Percentual do limite de crédito utilizado"
                tone={isCreditTight ? "warning" : "accent"}
              />
            </div>

            <div className="border-border border-t pt-4">
              <DescriptionList
                columns={1}
                items={[
                  {
                    label: "Limite de crédito",
                    value: formatBrl(customer.creditLimitCents),
                    numeric: true,
                  },
                  {
                    label: "Crédito utilizado",
                    value: formatBrl(customer.creditUsedCents),
                    numeric: true,
                  },
                  {
                    label: "Crédito disponível",
                    value: formatBrl(customer.creditAvailableCents),
                    numeric: true,
                  },
                ]}
              />
            </div>
          </Card>

          {customer.status !== "ACTIVE" ? (
            <Banner tone="danger">
              {customer.status === "BLOCKED"
                ? "Cliente bloqueado no ERP. Novos pedidos ficam indisponíveis até a liberação do financeiro."
                : "Cliente inativo no ERP. O cadastro precisa ser reativado no ERP para novas vendas."}
            </Banner>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
