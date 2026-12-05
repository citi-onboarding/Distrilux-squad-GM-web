import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import type { AddItemBody } from "@/features/orders/api/orders-api";
import {
  type ChangeOutcome,
  type DraftChange,
  MIN_PRODUCT_SEARCH_LENGTH,
  useDraftChangeMutation,
  useDraftQuery,
  useProductSearchQuery,
} from "@/features/orders/api/orders-queries";
import type { Draft } from "@/features/orders/api/orders-schemas";
import { DraftItemsTable } from "@/features/orders/components/draft-items-table";
import { DraftSummary } from "@/features/orders/components/draft-summary";
import { ProductResults } from "@/features/orders/components/product-results";
import { refusalDetail } from "@/features/orders/lib/api-refusal";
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

function profilePath(code: string): string {
  return `/clientes/${encodeURIComponent(code)}`;
}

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
  const [text, setText] = useState("");
  const q = useDebounced(text.trim(), SEARCH_PAUSE_MS);
  const searchQuery = useProductSearchQuery(apiClient, q);
  const searching = q.length >= MIN_PRODUCT_SEARCH_LENGTH;

  return (
    <div className="grid gap-3">
      <TextField
        label="Buscar produto"
        type="search"
        value={text}
        onChange={setText}
        placeholder="Buscar produto por código ou descrição"
        autoComplete="off"
        maxLength={100}
      />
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
  const change = useDraftChangeMutation(apiClient, draft);
  // One change at a time; leaving waits for it.
  const saving = useRef<Promise<ChangeOutcome> | null>(null);
  const refusal = change.isError
    ? (refusalDetail(change.error) ?? "Não foi possível salvar a alteração.")
    : null;
  const full = draft.itemCount >= draft.maxItems;

  function send(next: DraftChange): Promise<ChangeOutcome> {
    if (saving.current !== null) return Promise.resolve("busy");
    const outcome = change
      .mutateAsync(next)
      .then(
        (): ChangeOutcome => "saved",
        (): ChangeOutcome => "failed",
      )
      .finally(() => {
        saving.current = null;
      });
    saving.current = outcome;
    return outcome;
  }

  // A quantity left for this button is saved first; if it fails, the screen stays.
  async function saveAndLeave() {
    const pending = saving.current;
    if (pending !== null && (await pending) === "failed") return;
    void navigate(profilePath(draft.customer.code));
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        backLabel={draft.customer.legalName}
        backTo={profilePath(draft.customer.code)}
        title={`Novo pedido · ${draft.customer.legalName}`}
        subtitle={
          change.isPending
            ? "Salvando..."
            : `Rascunho #${String(draft.id)} salvo automaticamente às ${formatSavedTime(draft.savedAt)}`
        }
      />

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
                busy={change.isPending}
                onAdd={(body) => void send({ kind: "add", body })}
              />
            </div>
          </Card>

          <Card
            title={`Itens do pedido (${String(draft.itemCount)}/${String(draft.maxItems)})`}
            titleStyle="kicker"
          >
            <DraftItemsTable
              items={draft.items}
              busy={change.isPending}
              onChangeQuantity={(productCode, quantity) =>
                send({ kind: "change", productCode, quantity })
              }
              onRemove={(productCode) =>
                void send({ kind: "remove", productCode })
              }
            />
          </Card>
        </div>

        <aside className="grid min-w-0 gap-3" aria-label="Resumo">
          <DraftSummary
            draft={draft}
            actions={
              <Button onClick={() => void saveAndLeave()}>
                Salvar rascunho e sair
              </Button>
            }
          />
        </aside>
      </div>
    </div>
  );
}

export function DraftOrderPage() {
  const apiClient = useApiClient();
  const [searchParams] = useSearchParams();
  const customerCode = searchParams.get("cliente")?.trim() || null;
  const draftQuery = useDraftQuery(apiClient, customerCode);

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

  return <DraftEditor draft={draftQuery.data} />;
}
