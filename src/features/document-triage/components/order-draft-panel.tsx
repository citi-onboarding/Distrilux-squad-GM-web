import { useId, useState } from "react";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Dialog } from "@/shared/ui/dialog";

import { useCreateDraftMutation } from "../api/document-triage-queries";
import type {
  DraftRequest,
  Triage,
  TriageCustomer,
} from "../api/document-triage-schemas";
import { draftRefusal, type DraftRefusal } from "../lib/draft-refusal";
import {
  changeLine,
  changeUnmatched,
  draftLines,
  missingForDraft,
  startReview,
  type DraftReview,
} from "../lib/draft-review";
import { draftPath, orderPath, TRIAGE_LINK_CLASSES } from "../lib/triage-paths";
import { CustomerChoice, type RenderCustomerSearch } from "./customer-choice";
import { DraftReviewList, type RenderProductSearch } from "./draft-review-list";
import { OrderLinesTable } from "./order-lines-table";

export type OrderDraftPanelProps = {
  client: ApiClient;
  triage: Triage & { order: NonNullable<Triage["order"]> };
  renderCustomerSearch: RenderCustomerSearch;
  renderProductSearch: RenderProductSearch;
};

/**
 * An order read from a PDF becomes a draft only when the person chose the
 * customer and reviewed the marked lines (RN-10); prices stay in the API (RN-05).
 */
export function OrderDraftPanel({
  client,
  triage,
  renderCustomerSearch,
  renderProductSearch,
}: OrderDraftPanelProps) {
  const hintId = useId();
  const [customer, setCustomer] = useState<TriageCustomer | null>(
    triage.customer.match,
  );
  const [review, setReview] = useState<DraftReview>(() =>
    startReview(triage.order),
  );
  const [searchingFor, setSearchingFor] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<DraftRefusal | null>(null);
  const [created, setCreated] = useState<number | null>(null);
  const draft = useCreateDraftMutation(client, triage.id);

  const missing = missingForDraft(review, customer?.code ?? null);
  const drafted = triage.status.kind === "draft_created";

  function send(mode?: DraftRequest["mode"]) {
    if (!customer) return;
    setRefusal(null);
    draft.mutate(
      {
        customerCode: customer.code,
        ...(mode ? { mode } : {}),
        lines: draftLines(review),
      },
      {
        onSuccess: (result) => setCreated(result.order.id),
        onError: (error) => setRefusal(draftRefusal(error)),
      },
    );
  }

  const openDraft = refusal?.kind === "open-draft" ? refusal : null;
  const message = refusal?.kind === "message" ? refusal : null;
  const customerDraftPath = draftPath(
    customer?.code ?? triage.customer.match?.code ?? "",
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <CustomerChoice
        triage={triage}
        chosen={customer}
        onChoose={setCustomer}
        renderCustomerSearch={renderCustomerSearch}
      />
      <OrderLinesTable items={triage.order.items} />
      {created !== null ? (
        <Banner tone="success" role="status">
          <span>Rascunho criado: pedido {created}</span>{" "}
          <Link to={customerDraftPath} className={TRIAGE_LINK_CLASSES}>
            Abrir o rascunho
          </Link>
        </Banner>
      ) : drafted ? (
        <Link to={customerDraftPath} className={TRIAGE_LINK_CLASSES}>
          Abrir o rascunho
        </Link>
      ) : (
        <>
          <DraftReviewList
            review={review}
            searchingFor={searchingFor}
            onSearch={setSearchingFor}
            onLine={(key, change) =>
              setReview((current) => changeLine(current, key, change))
            }
            onUnmatched={(key, change) =>
              setReview((current) => changeUnmatched(current, key, change))
            }
            renderProductSearch={renderProductSearch}
          />
          {message ? (
            <Banner tone="danger" role="alert">
              <span>{message.text}</span>
              {message.orderId !== null ? (
                <>
                  {" "}
                  <Link
                    to={orderPath(message.orderId)}
                    className={TRIAGE_LINK_CLASSES}
                  >
                    Ver o pedido {message.orderId}
                  </Link>
                </>
              ) : null}
            </Banner>
          ) : null}
          <div className="flex flex-col gap-2">
            <div>
              <Button
                variant="primary"
                disabled={missing.length > 0 || draft.isPending}
                aria-describedby={missing.length > 0 ? hintId : undefined}
                onClick={() => send()}
              >
                Criar rascunho
              </Button>
            </div>
            {missing.length > 0 ? (
              <ul id={hintId} className="text-ink-muted m-0 pl-5 text-sm">
                {missing.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
            <p className="text-ink-subtle m-0 text-xs">
              Ao confirmar, os itens viram um pedido em montagem e seguem as
              regras de crédito e envio. O agente nunca envia nada ao ERP.
            </p>
          </div>
        </>
      )}
      <Dialog
        open={openDraft !== null}
        onClose={() => setRefusal(null)}
        title={`Esse cliente já tem um pedido em montagem (pedido ${String(
          openDraft?.orderId ?? "",
        )}).`}
        description="Acrescente os itens a esse pedido ou substitua os itens dele."
        footer={
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => send("add")}>
              Acrescentar ao pedido
            </Button>
            <Button variant="secondary" onClick={() => send("replace")}>
              Substituir os itens
            </Button>
            <Button variant="ghost" onClick={() => setRefusal(null)}>
              Cancelar
            </Button>
          </div>
        }
      >
        <a
          href={customerDraftPath}
          target="_blank"
          rel="noreferrer"
          className={TRIAGE_LINK_CLASSES}
        >
          Ver o rascunho
        </a>
      </Dialog>
    </div>
  );
}
