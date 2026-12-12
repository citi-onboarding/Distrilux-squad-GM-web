import { Link, useParams } from "react-router-dom";

import {
  useTriagePdfQuery,
  useTriageQuery,
} from "@/features/document-triage/api/document-triage-queries";
import type { AuthenticatedUser } from "@/features/auth/types/auth";
import type { Triage } from "@/features/document-triage/api/document-triage-schemas";
import {
  ContractActions,
  OtherDocumentActions,
} from "@/features/document-triage/components/document-actions";
import { DiscardDocument } from "@/features/document-triage/components/discard-document";
import { OrderDraftPanel } from "@/features/document-triage/components/order-draft-panel";
import { PdfPanel } from "@/features/document-triage/components/pdf-panel";
import { TriageResult } from "@/features/document-triage/components/triage-result";
import {
  TRIAGE_HOME_PATH,
  TRIAGE_LINK_CLASSES,
} from "@/features/document-triage/lib/triage-paths";
import { ApiError } from "@/shared/lib/api/errors";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";

import { useApiClient } from "../api-client";
import { TriageCustomerSearch, TriageProductSearch } from "./triage-searches";

export function TriageResultPage({ user }: { user: AuthenticatedUser }) {
  const apiClient = useApiClient();
  const id = useParams().id ?? "";
  const triageQuery = useTriageQuery(apiClient, id);
  const pdfQuery = useTriagePdfQuery(apiClient, id);

  function kindPanel(triage: Triage) {
    if (triage.kind === "order" && triage.order) {
      return (
        <OrderDraftPanel
          client={apiClient}
          triage={{ ...triage, order: triage.order }}
          renderCustomerSearch={(onChoose) => (
            <TriageCustomerSearch onChoose={onChoose} />
          )}
          renderProductSearch={(onChoose) => (
            <TriageProductSearch onChoose={onChoose} />
          )}
        />
      );
    }
    if (triage.kind === "contract" && triage.contract) {
      return (
        <ContractActions
          client={apiClient}
          documentId={triage.id}
          proposal={triage.contract.proposal}
          isManager={user.papel === "GERENTE"}
        />
      );
    }
    if (triage.kind === "other") {
      return (
        <OtherDocumentActions
          client={apiClient}
          documentId={triage.id}
          summary={triage.summary}
          suggestedDestination={triage.suggestedDestination}
        />
      );
    }
    return null;
  }

  let content;
  if (triageQuery.isError) {
    const notFound =
      triageQuery.error instanceof ApiError &&
      (triageQuery.error.status === 404 || triageQuery.error.status === 400);
    content = notFound ? (
      <EmptyState
        description="Documento não encontrado."
        action={
          <Link to={TRIAGE_HOME_PATH} className={TRIAGE_LINK_CLASSES}>
            Voltar para a triagem
          </Link>
        }
      />
    ) : (
      <EmptyState
        description="Não foi possível carregar a triagem."
        action={
          <Button variant="primary" onClick={() => void triageQuery.refetch()}>
            Tentar novamente
          </Button>
        }
      />
    );
  } else if (triageQuery.data === undefined) {
    content = <LoadingState message="Carregando a triagem..." />;
  } else {
    const triage = triageQuery.data;
    content = (
      <>
        <PageHeader title="Resultado da triagem" subtitle={triage.fileName} />
        <TriageResult
          triage={triage}
          pdf={
            <PdfPanel
              fileName={triage.fileName}
              pdf={pdfQuery.data}
              failed={pdfQuery.isError}
            />
          }
          kindPanel={kindPanel(triage)}
          discardAction={
            <DiscardDocument client={apiClient} documentId={triage.id} />
          }
          illegibleActions={
            <>
              <Link to={TRIAGE_HOME_PATH} className={TRIAGE_LINK_CLASSES}>
                Enviar outro documento
              </Link>
              <Link to="/clientes" className={TRIAGE_LINK_CLASSES}>
                Montar pedido manualmente
              </Link>
            </>
          }
        />
      </>
    );
  }

  return <div className="flex min-w-0 flex-col gap-4">{content}</div>;
}
