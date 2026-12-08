import { Link, useLocation, useParams } from "react-router-dom";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import {
  useOrderHistoryQuery,
  useOrderQuery,
  useTryOrderAgain,
} from "@/features/orders/api/orders-queries";
import type {
  Draft,
  OrderHistoryEntry,
} from "@/features/orders/api/orders-schemas";
import { OrderItemsList } from "@/features/orders/components/order-items-list";
import { newOrderPath } from "@/features/customers/lib/customer-paths";
import { OrderMessage } from "@/features/orders/components/order-message";
import { refusalDetail, SEND_FAILED } from "@/features/orders/lib/api-refusal";
import { SummaryFigures } from "@/features/orders/components/summary-figures";
import { formatHistoryTime } from "@/features/orders/lib/order-format";
import {
  ORDER_LIST_PATH,
  readOrderId,
  type OrderDetailState,
} from "@/features/orders/lib/order-paths";
import { ORDER_STATUS_LABELS } from "@/features/orders/lib/order-status";
import { ApiError } from "@/shared/lib/api/errors";
import { formatBrl } from "@/shared/lib/format-money";
import { Badge } from "@/shared/ui/badge";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Timeline, type TimelineEntry } from "@/shared/ui/timeline";

import { useApiClient } from "../api-client";

const NOT_FOUND = "Pedido não encontrado.";
const LINK_CLASSES = "text-brand hover:text-brand-light font-semibold";

function refusalOf(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  if (error.status === 403) return "Este pedido é de outra carteira.";
  if (error.status === 404) return NOT_FOUND;
  return null;
}

/** The history newest first, as in the prototype; the API answers it oldest first. */
function historyEntries(history: OrderHistoryEntry[]): TimelineEntry[] {
  return history
    .map((entry, index) => {
      const status = ORDER_STATUS_LABELS[entry.toStatus];
      return {
        id: String(index),
        title: status.label,
        previousLabel:
          entry.fromStatus === null
            ? undefined
            : `(antes: ${ORDER_STATUS_LABELS[entry.fromStatus].label})`,
        timestamp: formatHistoryTime(entry.at),
        actor: entry.by,
        note: entry.message ?? undefined,
        tone: status.tone,
      };
    })
    .reverse();
}

function StatusHistory({ orderId }: { orderId: number }) {
  const apiClient = useApiClient();
  const historyQuery = useOrderHistoryQuery(apiClient, orderId);

  return (
    <Card title="Histórico de status" titleStyle="kicker">
      {historyQuery.isError ? (
        <p className="text-danger text-sm">
          Não foi possível carregar o histórico.
        </p>
      ) : historyQuery.data ? (
        <Timeline
          label="Histórico de status"
          items={historyEntries(historyQuery.data.history)}
        />
      ) : (
        <LoadingState message="Carregando histórico..." />
      )}
    </Card>
  );
}

/** **Continuar montando** on a draft and **Tentar de novo** after a sending error. */
function OrderActions({ order }: { order: Draft }) {
  const apiClient = useApiClient();
  const tryAgain = useTryOrderAgain(apiClient, order.id);
  const problem =
    tryAgain.error === null
      ? null
      : (refusalDetail(tryAgain.error) ?? SEND_FAILED);

  if (order.status === "RASCUNHO") {
    return (
      <Banner
        tone="neutral"
        action={
          <Link to={newOrderPath(order.customer.code)} className={LINK_CLASSES}>
            Continuar montando
          </Link>
        }
      >
        Rascunho salvo. Continue de onde parou.
      </Banner>
    );
  }
  if (order.status !== "ERRO_ENVIO") return null;
  return (
    <div className="grid gap-3">
      {problem ? <Banner tone="danger">{problem}</Banner> : null}
      <div>
        <Button
          variant="primary"
          loading={tryAgain.isPending}
          onClick={() => tryAgain.mutate(order.totalCents)}
        >
          Tentar de novo
        </Button>
      </div>
    </div>
  );
}

function OrderDetail({
  order,
  backTo,
  canAct,
}: {
  order: Draft;
  backTo: string;
  canAct: boolean;
}) {
  const status = ORDER_STATUS_LABELS[order.status];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        backLabel="Voltar"
        backTo={backTo}
        title={`Pedido #${String(order.id)}`}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={status.tone}>{status.label}</Badge>
            <span>{order.customer.legalName}</span>
          </span>
        }
        actions={
          order.erpNumber === null ? null : (
            <Card variant="elevated">
              <p className="text-ink-muted text-[13px] font-semibold">
                Nº no ERP
              </p>
              <p className="text-ink-strong font-mono text-lg font-bold">
                {order.erpNumber}
              </p>
            </Card>
          )
        }
      />
      <OrderMessage order={order} />
      {canAct ? <OrderActions order={order} /> : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <Card
            title={`Itens do pedido (${String(order.itemCount)})`}
            titleStyle="kicker"
          >
            <OrderItemsList items={order.items} />
            <div className="border-border mt-4 border-t pt-3">
              <SummaryFigures
                figures={[
                  {
                    label: "Total",
                    value: formatBrl(order.totalCents),
                    strong: true,
                  },
                ]}
              />
            </div>
          </Card>
        </div>
        <aside className="grid min-w-0 gap-3" aria-label="Histórico">
          <StatusHistory orderId={order.id} />
        </aside>
      </div>
    </div>
  );
}

export function OrderDetailPage({ user }: { user: AuthenticatedUser }) {
  const apiClient = useApiClient();
  const params = useParams();
  const location = useLocation();
  const orderId = readOrderId(params.id);
  const orderQuery = useOrderQuery(apiClient, orderId);
  const from = (location.state as OrderDetailState | null)?.from;
  const backTo = from?.startsWith(ORDER_LIST_PATH) ? from : ORDER_LIST_PATH;

  const backToList = (
    <Link
      to={backTo}
      className="text-brand hover:text-brand-light font-semibold"
    >
      Voltar para Pedidos
    </Link>
  );

  if (orderId === null) {
    return <EmptyState description={NOT_FOUND} action={backToList} />;
  }
  if (orderQuery.isError) {
    const refusal = refusalOf(orderQuery.error);
    return refusal ? (
      <EmptyState description={refusal} action={backToList} />
    ) : (
      <EmptyState
        description="Não foi possível abrir o pedido."
        action={
          <Button variant="primary" onClick={() => void orderQuery.refetch()}>
            Tentar novamente
          </Button>
        }
      />
    );
  }
  if (!orderQuery.data) {
    return <LoadingState message="Carregando pedido..." />;
  }
  // Finance only reads (S2-11); the API refuses its changes anyway.
  const canAct = user.papel === "VENDEDOR" || user.papel === "GERENTE";
  return (
    <OrderDetail order={orderQuery.data} backTo={backTo} canAct={canAct} />
  );
}
