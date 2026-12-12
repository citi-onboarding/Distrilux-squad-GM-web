import { Link } from "react-router-dom";

import { useFinanceQueueQuery } from "@/features/orders/api/orders-queries";
import type { QueuedOrder } from "@/features/orders/api/orders-schemas";
import { formatDayAndTime } from "@/features/orders/lib/order-format";
import {
  FINANCE_QUEUE_PATH,
  orderPath,
  type OrderDetailState,
} from "@/features/orders/lib/order-paths";
import { formatBrl } from "@/shared/lib/format-money";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";

import { useApiClient } from "../api-client";

const FROM_QUEUE: OrderDetailState = { from: FINANCE_QUEUE_PATH };

// The look of a primary button, as the customer profile's links.
const OPEN_LINK_CLASSES =
  "ds-btn-primary border-brand bg-brand text-ink-inverse hover:border-brand-hover hover:bg-brand-hover inline-flex min-h-10 items-center justify-center rounded-md border px-4 text-sm font-bold whitespace-nowrap no-underline transition-[background-color,border-color,box-shadow,transform] duration-200";

function Figure({
  label,
  value,
  danger = false,
}: {
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-ink-muted text-[13px] font-semibold">{label}</p>
      <p
        className={`text-lg font-bold whitespace-nowrap tabular-nums ${danger ? "text-danger" : "text-ink-strong"}`}
      >
        {value}
      </p>
    </div>
  );
}

/** One order waiting: who, why, and by how much it passes the credit. */
function QueuedOrderCard({ order }: { order: QueuedOrder }) {
  const headingId = `fila-pedido-${String(order.id)}`;
  return (
    <article
      aria-labelledby={headingId}
      className="ds-card border-border flex flex-wrap items-center gap-5 rounded-xl border p-5"
    >
      <div className="min-w-0 flex-[2_1_260px]">
        <h2
          id={headingId}
          className="flex flex-wrap items-baseline gap-2.5 text-base"
        >
          <span className="font-mono font-bold">{`#${String(order.id)}`}</span>
          <span className="text-ink-strong font-bold">
            {order.customer.legalName}
          </span>
        </h2>
        <p className="text-ink-muted mt-1 text-sm">
          {`${order.sellerName} · encaminhado em ${formatDayAndTime(order.forwardedAt)}`}
        </p>
        <p className="text-ink mt-2.5 text-sm leading-relaxed">
          {`“${order.justification}”`}
        </p>
      </div>
      {/* Three columns while they fit; a value never breaks between R$ and the number. */}
      <div className="grid flex-[1_1_300px] grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-3">
        <Figure label="Total" value={formatBrl(order.totalCents)} />
        <Figure label="Disponível" value={formatBrl(order.availableCents)} />
        <Figure label="Passou" value={formatBrl(order.exceedsByCents)} danger />
      </div>
      <Link
        to={orderPath(order.id)}
        state={FROM_QUEUE}
        aria-label={`Abrir e decidir: pedido #${String(order.id)}`}
        className={OPEN_LINK_CLASSES}
      >
        Abrir e decidir
      </Link>
    </article>
  );
}

/** Fila do financeiro (S3-14): the blocked orders sellers forwarded. */
export function FinanceQueuePage() {
  const apiClient = useApiClient();
  const queueQuery = useFinanceQueueQuery(apiClient);
  const orders = queueQuery.data?.orders;

  let content;
  if (queueQuery.isError) {
    content = (
      <EmptyState
        description="Não foi possível carregar a fila."
        action={
          <Button variant="primary" onClick={() => void queueQuery.refetch()}>
            Tentar novamente
          </Button>
        }
      />
    );
  } else if (orders === undefined) {
    content = <LoadingState message="Carregando a fila..." />;
  } else if (orders.length === 0) {
    content = (
      <EmptyState
        title="Nenhum pedido aguardando decisão"
        description="Quando um vendedor encaminhar um pedido barrado por crédito, ele aparece aqui."
      />
    );
  } else {
    content = (
      <div className="grid gap-3">
        {orders.map((order) => (
          <QueuedOrderCard key={order.id} order={order} />
        ))}
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="Fila do financeiro"
        subtitle="Pedidos barrados por crédito que os vendedores encaminharam. Aprovar envia o pedido ao ERP."
        actions={
          orders === undefined ? null : (
            <Badge tone="warning">{`${String(orders.length)} aguardando`}</Badge>
          )
        }
      />
      {content}
    </div>
  );
}
