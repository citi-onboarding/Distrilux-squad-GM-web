import { useId } from "react";
import { Link } from "react-router-dom";

import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { DataTable } from "@/shared/ui/data-table";
import { DescriptionList } from "@/shared/ui/description-list";
import { EmptyState } from "@/shared/ui/empty-state";
import { PageHeader } from "@/shared/ui/page-header";

import type { CustomerProfile } from "../api/customers-schemas";
import { newOrderPath } from "../lib/customer-paths";
import {
  formatBrl,
  formatCalendarDate,
  formatCityState,
  formatCnpj,
  formatDataAsOf,
} from "../lib/format-customer";
import { CustomerStatusBadge } from "./customer-status-badge";

type OverdueReceivable = CustomerProfile["overdueReceivables"][number];

// Same look as the primary Button, for the link that opens a new order.
const PRIMARY_LINK_CLASSES =
  "ds-btn-primary border-brand bg-brand text-ink-inverse hover:border-brand-hover hover:bg-brand-hover inline-flex min-h-10 items-center justify-center rounded-md border px-4 text-sm font-bold whitespace-nowrap no-underline transition-[background-color,border-color,box-shadow,transform] duration-200";

function NewOrderAction({ profile }: { profile: CustomerProfile }) {
  const reasonId = useId();

  if (profile.credit.canOrder) {
    return (
      <Link to={newOrderPath(profile.code)} className={PRIMARY_LINK_CLASSES}>
        Novo pedido
      </Link>
    );
  }

  return (
    <div className="flex max-w-md flex-col items-start gap-2 sm:items-end">
      <Button variant="primary" disabled aria-describedby={reasonId}>
        Novo pedido
      </Button>
      <p id={reasonId} className="text-danger text-[13px] font-medium">
        {profile.credit.orderBlock?.message ??
          "Este cliente não pode receber pedidos agora."}
      </p>
    </div>
  );
}

function CreditBreakdown({ credit }: { credit: CustomerProfile["credit"] }) {
  const lines = [
    { label: "Limite de crédito", sign: "", cents: credit.limitCents },
    { label: "Em aberto", sign: "−", cents: credit.openCents },
    { label: "Vencido", sign: "−", cents: credit.overdueCents },
  ];

  return (
    <Card title="Limite disponível" titleStyle="kicker" variant="elevated">
      <dl className="grid gap-3">
        {lines.map((line) => (
          <div
            key={line.label}
            className="flex items-baseline justify-between gap-4"
          >
            <dt className="text-ink-muted text-[13px] font-semibold">
              {line.sign ? `${line.sign} ` : ""}
              {line.label}
            </dt>
            <dd className="text-ink-strong m-0 font-semibold tabular-nums">
              {formatBrl(line.cents)}
            </dd>
          </div>
        ))}
        <div className="border-border flex items-baseline justify-between gap-4 border-t pt-3">
          <dt className="text-ink-strong text-sm font-bold">= Disponível</dt>
          <dd
            className={`font-display m-0 text-[28px] leading-none font-bold tabular-nums ${
              credit.availableCents < 0 ? "text-danger" : "text-ink-strong"
            }`}
          >
            {formatBrl(credit.availableCents)}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

function OverdueReceivables({
  receivables,
}: {
  receivables: readonly OverdueReceivable[];
}) {
  return (
    <Card title="Títulos vencidos" titleStyle="kicker">
      <DataTable
        caption="Títulos vencidos"
        columns={[
          {
            id: "number",
            header: "Título",
            tone: "mono",
            render: (receivable) => String(receivable.number),
          },
          {
            id: "installment",
            header: "Parcela",
            render: (receivable) => receivable.installment,
          },
          {
            id: "dueOn",
            header: "Vencimento",
            cellClassName: "whitespace-nowrap",
            render: (receivable) => formatCalendarDate(receivable.dueOn),
          },
          {
            id: "daysOverdue",
            header: "Dias de atraso",
            align: "right",
            render: (receivable) => String(receivable.daysOverdue),
          },
          {
            id: "amount",
            header: "Valor",
            align: "right",
            cellClassName: "whitespace-nowrap tabular-nums",
            render: (receivable) => formatBrl(receivable.amountCents),
          },
        ]}
        rows={receivables}
        getRowKey={(receivable) =>
          `${receivable.number}-${receivable.installment}`
        }
        emptyDescription="Nenhum título vencido."
        minWidthClassName="min-w-[560px]"
      />
    </Card>
  );
}

function Sprint3Block({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card title={title} titleStyle="kicker">
      <div className="flex flex-col items-start gap-2">
        <Badge tone="info">Chega na Sprint 3</Badge>
        <p className="text-ink-muted text-sm">{description}</p>
      </div>
    </Card>
  );
}

export function CustomerProfileView({ profile }: { profile: CustomerProfile }) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        backLabel="Clientes"
        backTo="/clientes"
        kicker="Ficha do cliente"
        title={profile.legalName}
        badge={<CustomerStatusBadge status={profile.status} />}
        subtitle={
          profile.dataAsOf === null
            ? "Dados ainda não sincronizados com o ERP."
            : `Dados de ${formatDataAsOf(profile.dataAsOf)}`
        }
        actions={<NewOrderAction profile={profile} />}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-6">
          <Card title="Identificação" titleStyle="kicker">
            <DescriptionList
              columns={3}
              items={[
                { label: "Código do cliente", value: profile.code, mono: true },
                { label: "CNPJ", value: formatCnpj(profile.cnpj), mono: true },
                { label: "Segmento", value: profile.segment },
                {
                  label: "Cidade/UF",
                  value: formatCityState(profile.city, profile.state),
                },
                { label: "Vendedor responsável", value: profile.sellerName },
              ]}
            />
          </Card>

          <OverdueReceivables receivables={profile.overdueReceivables} />

          <Card title="Pedidos deste cliente no portal" titleStyle="kicker">
            <EmptyState
              variant="inline"
              description="Nenhum pedido no portal ainda."
            />
          </Card>
        </div>

        <aside
          className="grid min-w-0 gap-3"
          aria-label="Crédito e acompanhamento"
        >
          <CreditBreakdown credit={profile.credit} />
          <Sprint3Block
            title="Risco de perda"
            description="O alerta de risco deste cliente aparece aqui."
          />
          <Sprint3Block
            title="Ligações"
            description="As ligações registradas para este cliente aparecem aqui."
          />
        </aside>
      </div>
    </div>
  );
}

export function CustomerProfileProblem({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <EmptyState
      description={message}
      action={
        retry ? (
          <Button variant="primary" onClick={retry}>
            Tentar novamente
          </Button>
        ) : (
          <Link
            to="/clientes"
            className="text-brand hover:text-brand-light font-semibold"
          >
            Voltar para Clientes
          </Link>
        )
      }
    />
  );
}
