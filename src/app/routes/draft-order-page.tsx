import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import {
  customerProfilePath as profilePath,
  newOrderPath,
} from "@/features/customers/lib/customer-paths";
import type { AddItemBody } from "@/features/orders/api/orders-api";
import {
  MIN_PRODUCT_SEARCH_LENGTH,
  useDraftChanges,
  useDraftQuery,
  useOrderAction,
  useProductSearchQuery,
  useSavedOrder,
  useStartNewOrder,
  type DraftChange,
} from "@/features/orders/api/orders-queries";
import type { Draft, OrderStatus } from "@/features/orders/api/orders-schemas";
import { DraftItemsTable } from "@/features/orders/components/draft-items-table";
import { DraftSummary } from "@/features/orders/components/draft-summary";
import { OrderMessage } from "@/features/orders/components/order-message";
import { OrderView } from "@/features/orders/components/order-view";
import { ProductCatalog } from "@/features/orders/components/product-catalog";
import { SendOrderButton } from "@/features/orders/components/send-order-button";
import { ProductResults } from "@/features/orders/components/product-results";
import {
  FORWARD_FAILED,
  refusalDetail,
  SEND_FAILED,
} from "@/features/orders/lib/api-refusal";
import { formatSavedTime } from "@/features/orders/lib/order-format";
import { ApiError } from "@/shared/lib/api/errors";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";
import { TextField } from "@/shared/ui/text-field";

import { useApiClient } from "../api-client";

const SEARCH_PAUSE_MS = 300;
const LINK_CLASSES = "text-brand hover:text-brand-light font-semibold";

function useDebounced(value: string, delayMs: number): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

function ProductSearch({
  busy,
  onAdd,
}: {
  busy: boolean;
  onAdd: (body: AddItemBody) => void;
}) {
  const apiClient = useApiClient();
  const catalogId = useId();
  const [text, setText] = useState("");
  const [catalogOpen, setCatalogOpen] = useState(false);
  const q = useDebounced(text.trim(), SEARCH_PAUSE_MS);
  // While the catalog is open, it takes the search (S3-19).
  const searchQuery = useProductSearchQuery(apiClient, catalogOpen ? "" : q);
  const searching = !catalogOpen && q.length >= MIN_PRODUCT_SEARCH_LENGTH;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <TextField
            label="Buscar produto"
            type="search"
            value={text}
            onChange={setText}
            placeholder="Buscar produto por código ou descrição"
            autoComplete="off"
            maxLength={100}
          />
        </div>
        <Button
          aria-expanded={catalogOpen}
          aria-controls={catalogOpen ? catalogId : undefined}
          onClick={() => setCatalogOpen((open) => !open)}
        >
          {catalogOpen ? "Fechar catálogo" : "Ver catálogo"}
        </Button>
      </div>
      {catalogOpen ? (
        <ProductCatalog
          id={catalogId}
          client={apiClient}
          q={q}
          busy={busy}
          onAdd={onAdd}
        />
      ) : null}
      {!searching ? null : searchQuery.isError ? (
        <p className="text-danger text-sm">Não foi possível buscar produtos.</p>
      ) : searchQuery.data ? (
        <ProductResults
          products={searchQuery.data.products}
          total={searchQuery.data.total}
          busy={busy}
          onAdd={onAdd}
        />
      ) : (
        <p className="text-ink-muted text-sm">Buscando produtos...</p>
      )}
    </div>
  );
}

function DraftEditor({ draft }: { draft: Draft }) {
  const apiClient = useApiClient();
  const navigate = useNavigate();
  const changes = useDraftChanges(apiClient, draft);
  const action = useOrderAction(apiClient, draft);
  const sending = action.isPending;
  const busy = changes.isPending || sending;
  const actionRefusal =
    action.error === null ? null : (refusalDetail(action.error) ?? SEND_FAILED);
  const refusal =
    changes.error === null
      ? null
      : (refusalDetail(changes.error) ??
        "Não foi possível salvar a alteração.");
  const full = draft.itemCount >= draft.maxItems;
  const savedOrder = useSavedOrder(draft.customer.code);

  // A saved change answers a sending's refusal, so the refusal goes away.
  async function change(c: DraftChange) {
    const outcome = await changes.send(c);
    if (outcome === "saved") action.reset();
    return outcome;
  }

  // A quantity typed right before is saved first; the total sent is the saved one (RN-05).
  async function send() {
    if ((await changes.whenSaved()) === "failed") return;
    const saved = savedOrder() ?? draft;
    action.mutate({ kind: "submit", confirmedTotalCents: saved.totalCents });
  }

  // A quantity left for this button is saved first; if it fails, the screen stays.
  async function saveAndLeave() {
    if ((await changes.whenSaved()) === "failed") return;
    void navigate(profilePath(draft.customer.code));
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        backLabel={draft.customer.legalName}
        backTo={profilePath(draft.customer.code)}
        title={`Novo pedido · ${draft.customer.legalName}`}
        subtitle={
          sending
            ? "Enviando ao ERP..."
            : changes.isPending
              ? "Salvando..."
              : `Rascunho #${String(draft.id)} salvo automaticamente às ${formatSavedTime(draft.savedAt)}`
        }
      />

      {actionRefusal ? <Banner tone="danger">{actionRefusal}</Banner> : null}
      <OrderMessage order={draft} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* grid-cols-1 keeps each card within the column, so the items table scrolls inside it. */}
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <Card title="Adicionar produto" titleStyle="kicker">
            <div className="grid gap-3">
              {full ? (
                <Banner tone="info">
                  O pedido já tem {draft.maxItems} itens, o máximo permitido.
                </Banner>
              ) : null}
              {draft.conversion ? (
                <p
                  role="status"
                  aria-label="Conversão para rolos"
                  className="bg-warning-subtle text-warning ring-brand/35 rounded-md px-3 py-2 text-sm font-semibold ring-1 ring-inset"
                >
                  {draft.conversion.notice} Avise o cliente.
                </p>
              ) : null}
              {refusal ? <Banner tone="danger">{refusal}</Banner> : null}
              <ProductSearch
                busy={busy}
                onAdd={(body) => void change({ kind: "add", body })}
              />
            </div>
          </Card>

          <Card
            title={`Itens do pedido (${String(draft.itemCount)}/${String(draft.maxItems)})`}
            titleStyle="kicker"
          >
            <DraftItemsTable
              items={draft.items}
              busy={busy}
              onChangeQuantity={(productCode, quantity) =>
                change({ kind: "change", productCode, quantity })
              }
              onRemove={(productCode) =>
                void change({ kind: "remove", productCode })
              }
            />
          </Card>
        </div>

        <aside className="grid min-w-0 gap-3" aria-label="Resumo">
          <DraftSummary
            draft={draft}
            actions={
              <>
                <SendOrderButton
                  draft={draft}
                  sending={sending}
                  busy={busy}
                  onSend={() => void send()}
                />
                <Button disabled={sending} onClick={() => void saveAndLeave()}>
                  Salvar rascunho e sair
                </Button>
              </>
            }
          />
        </aside>
      </div>
    </div>
  );
}

/** An order that is no longer a draft, with the action its status allows. */
function SentOrder({
  order,
  onRefresh,
  refreshing,
}: {
  order: Draft;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const apiClient = useApiClient();
  const action = useOrderAction(apiClient, order);
  const startNewOrder = useStartNewOrder(order.customer.code);
  const problem =
    action.error === null
      ? null
      : (refusalDetail(action.error) ??
        (action.variables?.kind === "forward" ? FORWARD_FAILED : SEND_FAILED));
  return (
    <OrderView
      order={order}
      profilePath={profilePath(order.customer.code)}
      newOrderPath={newOrderPath(order.customer.code)}
      busy={action.isPending || refreshing}
      problem={problem}
      onReopen={() => action.mutate({ kind: "reopen" })}
      onForward={(justification) =>
        action.mutate({ kind: "forward", justification })
      }
      onTryAgain={(confirmedTotalCents) =>
        action.mutate({ kind: "submit", confirmedTotalCents })
      }
      onRefresh={onRefresh}
      onNewOrder={startNewOrder}
    />
  );
}

/**
 * A sending, a reopening, or a new order changes the view: the focus goes to
 * its heading, so keyboard and screen reader users learn the new status. The
 * first status shown (the opening) leaves the focus alone.
 */
function useHeadingFocusOnStatusChange(status: OrderStatus | null) {
  const view = useRef<HTMLDivElement>(null);
  const shownStatus = useRef<OrderStatus | null>(null);
  useEffect(() => {
    if (status === null) return;
    const previous = shownStatus.current;
    shownStatus.current = status;
    if (previous === null || previous === status) return;
    const heading = view.current?.querySelector("h1");
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus();
  }, [status]);
  return view;
}

export function DraftOrderPage() {
  const apiClient = useApiClient();
  const [searchParams] = useSearchParams();
  const customerCode = searchParams.get("cliente")?.trim() || null;
  const draftQuery = useDraftQuery(apiClient, customerCode);
  const view = useHeadingFocusOnStatusChange(draftQuery.data?.status ?? null);

  if (customerCode === null) {
    return (
      <EmptyState
        description="Escolha um cliente na tela Clientes para montar um pedido."
        action={
          <Link to="/clientes" className={LINK_CLASSES}>
            Ir para Clientes
          </Link>
        }
      />
    );
  }

  if (draftQuery.isPending) {
    return <LoadingState message="Abrindo o pedido..." />;
  }

  if (draftQuery.isError) {
    const error = draftQuery.error;
    const status = error instanceof ApiError ? error.status : null;
    const detail = refusalDetail(error);
    if (
      detail !== null &&
      (status === 403 || status === 404 || status === 409)
    ) {
      return (
        <EmptyState
          description={detail}
          action={
            status === 409 ? (
              <Link to={profilePath(customerCode)} className={LINK_CLASSES}>
                Voltar para o cliente
              </Link>
            ) : (
              <Link to="/clientes" className={LINK_CLASSES}>
                Voltar para Clientes
              </Link>
            )
          }
        />
      );
    }
    return (
      <EmptyState
        description="Não foi possível abrir o pedido."
        action={
          <Button variant="primary" onClick={() => void draftQuery.refetch()}>
            Tentar novamente
          </Button>
        }
      />
    );
  }

  const order = draftQuery.data;
  return (
    <div ref={view} className="min-w-0">
      {order.status !== "RASCUNHO" ? (
        <SentOrder
          order={order}
          refreshing={draftQuery.isFetching}
          onRefresh={() => void draftQuery.refetch()}
        />
      ) : (
        <DraftEditor draft={order} />
      )}
    </div>
  );
}
