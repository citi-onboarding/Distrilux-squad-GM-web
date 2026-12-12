import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import {
  useOrderDetailAction,
  useOrderHistoryQuery,
  useOrderQuery,
  type OrderAction,
} from "@/features/orders/api/orders-queries";
import type {
  Draft,
  OrderHistoryEntry,
  OrderStatus,
} from "@/features/orders/api/orders-schemas";
import { ForwardToFinance } from "@/features/orders/components/forward-to-finance";
import { OrderItemsList } from "@/features/orders/components/order-items-list";
import { newOrderPath } from "@/features/customers/lib/customer-paths";
import { OrderMessage } from "@/features/orders/components/order-message";
import {
  FORWARD_FAILED,
  refusalDetail,
  SEND_FAILED,
} from "@/features/orders/lib/api-refusal";
import { SummaryFigures } from "@/features/orders/components/summary-figures";
import { formatHistoryTime } from "@/features/orders/lib/order-format";
import {
  FINANCE_QUEUE_PATH,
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
import { Dialog } from "@/shared/ui/dialog";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";
import { TextareaField } from "@/shared/ui/textarea-field";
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

/** The fallback when an action fails without a Portuguese refusal. */
const ACTION_FAILED: Record<OrderAction["kind"], string> = {
  submit: SEND_FAILED,
  reopen: SEND_FAILED,
  forward: FORWARD_FAILED,
  approve: "Não foi possível aprovar o pedido. Tente de novo.",
  refuse: "Não foi possível recusar o pedido. Tente de novo.",
};

const REASON_MISSING = "Escreva o motivo da recusa.";

/** Statuses whose stored message repeats what the page already shows. */
const DECIDED_STATUSES: readonly OrderStatus[] = [
  "AGUARDANDO_FINANCEIRO",
  "RECUSADO",
];

/** **Continuar montando** on a draft and **Tentar de novo** after a sending error. */
function OrderActions({
  order,
  busy,
  onTryAgain,
}: {
  order: Draft;
  busy: boolean;
  onTryAgain: () => void;
}) {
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
    <div>
      <Button variant="primary" loading={busy} onClick={onTryAgain}>
        Tentar de novo
      </Button>
    </div>
  );
}

/** A blocked order not yet forwarded: its figures and the forward (S3-14). */
function BlockedOrder({
  order,
  busy,
  onForward,
}: {
  order: Draft;
  busy: boolean;
  onForward: (justification: string) => void;
}) {
  const check = order.creditCheck;
  return (
    <Card
      title="Pedido barrado por crédito e ainda não encaminhado"
      variant="warning"
    >
      {check === null ? null : (
        <p className="text-ink mb-3 text-sm">
          {`Total ${formatBrl(check.totalCents)} · disponível ${formatBrl(check.availableCents)} · passou ${formatBrl(check.exceedsByCents)}. Para seguir, encaminhe ao financeiro com uma justificativa.`}
        </p>
      )}
      <ForwardToFinance busy={busy} onForward={onForward} />
    </Card>
  );
}

/** Finance's decision on an order waiting for it (S3-14). */
function FinanceDecision({
  order,
  busy,
  onApprove,
  onRefuse,
}: {
  order: Draft;
  busy: boolean;
  onApprove: () => void;
  onRefuse: () => void;
}) {
  const check = order.creditCheck;
  return (
    <Card title="Decisão do financeiro" variant="elevated">
      {check === null ? null : (
        <div className="grid gap-4">
          <SummaryFigures
            figures={[
              {
                label: "Total",
                value: formatBrl(check.totalCents),
                strong: true,
              },
              { label: "Disponível", value: formatBrl(check.availableCents) },
              {
                label: "Passou",
                value: formatBrl(check.exceedsByCents),
                danger: true,
              },
              {
                label: "Limite de crédito",
                value: formatBrl(check.limitCents),
              },
              { label: "Em aberto", value: formatBrl(check.openCents) },
              { label: "Vencido", value: formatBrl(check.overdueCents) },
            ]}
          />
          <p className="text-ink-muted text-sm">
            Números da conferência que barrou o pedido. Ao aprovar, o portal
            confere os preços de novo com o ERP antes de enviar.
          </p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-2.5">
        <Button disabled={busy} onClick={onRefuse}>
          Recusar
        </Button>
        <Button variant="primary" loading={busy} onClick={onApprove}>
          Aprovar e enviar ao ERP
        </Button>
      </div>
    </Card>
  );
}

/** The dialog **Recusar pedido** with a required reason (S3-14). */
function RefuseOrderDialog({
  orderId,
  busy,
  problem,
  onClose,
  onRefuse,
}: {
  orderId: number;
  busy: boolean;
  problem: string | null;
  onClose: () => void;
  onRefuse: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [missing, setMissing] = useState(false);

  function refuse() {
    const text = reason.trim();
    if (text === "") {
      setMissing(true);
      return;
    }
    onRefuse(text);
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Recusar pedido #${String(orderId)}`}
      description="O vendedor vai ver o motivo no pedido."
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" loading={busy} onClick={refuse}>
            Recusar pedido
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        {problem ? <Banner tone="danger">{problem}</Banner> : null}
        <TextareaField
          label="Motivo"
          value={reason}
          onChange={(value) => {
            setReason(value);
            setMissing(false);
          }}
          error={missing ? REASON_MISSING : undefined}
        />
      </div>
    </Dialog>
  );
}

function OrderDetail({
  order,
  backTo,
  canAct,
  decides,
}: {
  order: Draft;
  backTo: string;
  canAct: boolean;
  /** Finance decides on orders waiting for it (S3-14). */
  decides: boolean;
}) {
  const apiClient = useApiClient();
  const action = useOrderDetailAction(apiClient, order.id);
  const status = ORDER_STATUS_LABELS[order.status];
  const problem =
    action.error === null || action.variables === undefined
      ? null
      : (refusalDetail(action.error) ?? ACTION_FAILED[action.variables.kind]);
  // The outcome of an action that left the order in this status, if any.
  const outcome =
    action.data?.status === order.status ? action.data.message : null;
  const decided = DECIDED_STATUSES.includes(order.status);
  const [refusing, setRefusing] = useState(false);
  // The dialog lives only while the order waits: once another user decided
  // it, the order read again leaves the dialog, and its refusal shows on the page.
  const dialogOpen = refusing && order.status === "AGUARDANDO_FINANCEIRO";
  const refusingProblem = action.variables?.kind === "refuse" ? problem : null;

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
      {decided ? (
        outcome === null ? null : (
          <Banner tone="info" role="status">
            {outcome}
          </Banner>
        )
      ) : (
        <OrderMessage order={order} />
      )}
      {problem && !dialogOpen ? <Banner tone="danger">{problem}</Banner> : null}
      {order.status === "AGUARDANDO_FINANCEIRO" && !decides ? (
        <Banner tone="warning">Aguardando a decisão do financeiro.</Banner>
      ) : null}
      {order.status === "RECUSADO" ? (
        <Banner
          tone="danger"
          action={
            canAct ? (
              <Link
                to={newOrderPath(order.customer.code)}
                className={LINK_CLASSES}
              >
                Abrir pedido novo
              </Link>
            ) : undefined
          }
        >
          <span className="grid gap-1">
            <strong>Recusado pelo financeiro.</strong>
            {order.refusalReason === null ? null : (
              <span>{`Motivo: ${order.refusalReason}`}</span>
            )}
          </span>
        </Banner>
      ) : null}
      {decides && order.status === "AGUARDANDO_FINANCEIRO" ? (
        <>
          <FinanceDecision
            order={order}
            busy={action.isPending}
            onApprove={() =>
              action.mutate({
                kind: "approve",
                confirmedTotalCents: order.totalCents,
              })
            }
            onRefuse={() => {
              action.reset();
              setRefusing(true);
            }}
          />
          {/* Mounted only while open, so a cancelled reason is forgotten. */}
          {dialogOpen ? (
            <RefuseOrderDialog
              orderId={order.id}
              busy={action.isPending}
              problem={refusingProblem}
              onClose={() => {
                setRefusing(false);
                action.reset();
              }}
              onRefuse={(reason) => action.mutate({ kind: "refuse", reason })}
            />
          ) : null}
        </>
      ) : null}
      {canAct ? (
        <OrderActions
          order={order}
          busy={action.isPending}
          onTryAgain={() =>
            action.mutate({
              kind: "submit",
              confirmedTotalCents: order.totalCents,
            })
          }
        />
      ) : null}
      {canAct && order.status === "BLOQUEADO_CREDITO" ? (
        <BlockedOrder
          order={order}
          busy={action.isPending}
          onForward={(justification) =>
            action.mutate({ kind: "forward", justification })
          }
        />
      ) : null}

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
          {order.justification === null ? null : (
            <Card title="Justificativa do vendedor" titleStyle="kicker">
              <p className="text-ink text-[15px] leading-relaxed">
                {`“${order.justification}”`}
              </p>
            </Card>
          )}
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
  // Back to the filtered list or to the Fila do financeiro, as it came.
  const backTo =
    from === FINANCE_QUEUE_PATH || from?.startsWith(ORDER_LIST_PATH)
      ? from
      : ORDER_LIST_PATH;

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
  // Finance only reads (S2-11), except its decision on orders forwarded to
  // it (S3-14); the API refuses the other changes anyway.
  const canAct = user.papel === "VENDEDOR" || user.papel === "GERENTE";
  return (
    <OrderDetail
      order={orderQuery.data}
      backTo={backTo}
      canAct={canAct}
      decides={user.papel === "FINANCEIRO"}
    />
  );
}
