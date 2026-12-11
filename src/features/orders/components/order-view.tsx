import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { formatBrl } from "@/shared/lib/format-money";
import { Badge, type BadgeTone } from "@/shared/ui/badge";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";

import type { Draft, OrderStatus } from "../api/orders-schemas";
import { ForwardToFinance } from "./forward-to-finance";
import { OrderItemsList } from "./order-items-list";
import { OrderMessage } from "./order-message";
import { SummaryFigures, type SummaryFigure } from "./summary-figures";

type SentStatus = Exclude<OrderStatus, "RASCUNHO">;

const STATUS_LABELS: Record<SentStatus, { label: string; tone: BadgeTone }> = {
  BLOQUEADO_CREDITO: { label: "Bloqueado por crédito", tone: "warning" },
  ENVIANDO: { label: "Enviando ao ERP...", tone: "info" },
  ENVIADO: { label: "Enviado ao ERP", tone: "success" },
  ERRO_ENVIO: { label: "Erro de envio", tone: "danger" },
  AGUARDANDO_FINANCEIRO: { label: "Aguardando financeiro", tone: "warning" },
  RECUSADO: { label: "Recusado", tone: "danger" },
};

/** The statuses whose summary shows the figures of the credit check. */
const CHECKED_STATUSES: readonly OrderStatus[] = [
  "BLOQUEADO_CREDITO",
  "AGUARDANDO_FINANCEIRO",
  "RECUSADO",
];

const LINK_CLASSES =
  "text-brand hover:text-brand-light text-center text-sm font-semibold";

/** The figures of the summary for each status (sprint plan, screens 5 and 6). */
function figuresOf(order: Draft): SummaryFigure[] {
  const total = {
    label: "Total do pedido",
    value: formatBrl(order.totalCents),
    strong: true,
  };
  if (CHECKED_STATUSES.includes(order.status) && order.creditCheck !== null) {
    const check = order.creditCheck;
    return [
      { label: "Limite de crédito", value: formatBrl(check.limitCents) },
      { label: "Em aberto", value: formatBrl(check.openCents) },
      { label: "Vencido", value: formatBrl(check.overdueCents) },
      { label: "Disponível", value: formatBrl(check.availableCents) },
      { ...total, value: formatBrl(check.totalCents) },
      {
        label: "Passou do limite",
        value: formatBrl(check.exceedsByCents),
        danger: true,
      },
    ];
  }
  if (order.status === "ENVIADO") {
    return [
      { label: "Nº no ERP", value: String(order.erpNumber ?? "—") },
      total,
      {
        label: "Disponível após o pedido",
        value: formatBrl(order.credit.availableAfterCents),
      },
    ];
  }
  return [total];
}

export type OrderViewProps = {
  order: Draft;
  /** The customer's profile and a new order for the customer. */
  profilePath: string;
  newOrderPath: string;
  /** A sending, a reopening, or a reading is in progress. */
  busy: boolean;
  /** The refusal or failure of the last action, if any. */
  problem: string | null;
  onReopen: () => void;
  /** Forwards a blocked order to finance with the justification (S3-14). */
  onForward: (justification: string) => void;
  onTryAgain: (confirmedTotalCents: number) => void;
  onRefresh: () => void;
  /** Opens a new draft for the customer after a sent order. */
  onNewOrder: () => void;
};

/**
 * An order that can no longer be edited: blocked, waiting for finance,
 * refused, sending, sent, or with a sending error.
 */
export function OrderView({
  order,
  profilePath,
  newOrderPath,
  busy,
  problem,
  onReopen,
  onForward,
  onTryAgain,
  onRefresh,
  onNewOrder,
}: OrderViewProps) {
  const status = STATUS_LABELS[order.status as SentStatus];
  const backToCustomer = (
    <Link to={profilePath} className={LINK_CLASSES}>
      Voltar para o cliente
    </Link>
  );
  const newOrder = (
    <Link to={newOrderPath} className={LINK_CLASSES} onClick={onNewOrder}>
      Novo pedido
    </Link>
  );
  const actions: Record<SentStatus, ReactNode> = {
    BLOQUEADO_CREDITO: (
      <Button variant="primary" loading={busy} onClick={onReopen}>
        Ajustar pedido
      </Button>
    ),
    AGUARDANDO_FINANCEIRO: null,
    RECUSADO: newOrder,
    ENVIANDO: (
      <Button loading={busy} onClick={onRefresh}>
        Atualizar
      </Button>
    ),
    ENVIADO: (
      <>
        {backToCustomer}
        {newOrder}
      </>
    ),
    ERRO_ENVIO: (
      <Button
        variant="primary"
        loading={busy}
        onClick={() => onTryAgain(order.totalCents)}
      >
        Tentar de novo
      </Button>
    ),
  };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        backLabel={order.customer.legalName}
        backTo={profilePath}
        title={`Pedido #${String(order.id)} · ${order.customer.legalName}`}
        subtitle={<Badge tone={status.tone}>{status.label}</Badge>}
      />
      {problem ? <Banner tone="danger">{problem}</Banner> : null}
      <OrderMessage order={order} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <Card
            title={`Itens do pedido (${String(order.itemCount)})`}
            titleStyle="kicker"
          >
            <OrderItemsList items={order.items} />
          </Card>
        </div>

        <aside className="grid min-w-0 gap-3" aria-label="Resumo">
          <Card title="Resumo do pedido" titleStyle="kicker" variant="elevated">
            <SummaryFigures figures={figuresOf(order)} />
            <div className="mt-4 grid gap-2">
              {actions[order.status as SentStatus]}
              {order.status === "ENVIADO" ? null : backToCustomer}
            </div>
          </Card>
          {order.status === "BLOQUEADO_CREDITO" ? (
            <Card title="Encaminhar ao financeiro" titleStyle="kicker">
              <p className="text-ink-muted mb-3 text-sm">
                O envio está bloqueado. Reduza os itens ou encaminhe ao
                financeiro com uma justificativa: ele decide se libera.
              </p>
              <ForwardToFinance busy={busy} onForward={onForward} />
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
