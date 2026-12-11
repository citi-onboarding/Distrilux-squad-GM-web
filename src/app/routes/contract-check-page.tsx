import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  documentTriageQueryKeys,
  useTriagePdfQuery,
} from "@/features/document-triage/api/document-triage-queries";
import { PdfPanel } from "@/features/document-triage/components/pdf-panel";
import { useContractTriageQuery } from "@/features/supply-contracts/api/supply-contracts-queries";
import { ContractCheckForm } from "@/features/supply-contracts/components/contract-check-form";
import {
  CONTRACT_LINK_CLASSES,
  CONTRACTS_PATH,
  contractTriagePath,
} from "@/features/supply-contracts/lib/contract-paths";
import { ApiError } from "@/shared/lib/api/errors";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";

import { useApiClient } from "../api-client";
import { TriageCustomerSearch } from "./triage-searches";

/** Conferir o cadastro proposto (S3-08): the manager checks and saves. */
export function ContractCheckPage() {
  const { id = "" } = useParams();
  const apiClient = useApiClient();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const triageQuery = useContractTriageQuery(apiClient, id);
  const pdfQuery = useTriagePdfQuery(apiClient, id);
  const triagePath = contractTriagePath(id);

  const backLink = (
    <Link to={triagePath} className={CONTRACT_LINK_CLASSES}>
      Voltar para a triagem
    </Link>
  );

  if (triageQuery.isError) {
    const notFound =
      triageQuery.error instanceof ApiError &&
      (triageQuery.error.status === 404 || triageQuery.error.status === 400);
    return notFound ? (
      <EmptyState
        description="Documento não encontrado."
        action={
          <Link to="/importar" className={CONTRACT_LINK_CLASSES}>
            Voltar para a triagem
          </Link>
        }
      />
    ) : (
      <EmptyState
        description="Não foi possível carregar o contrato."
        action={
          <Button variant="primary" onClick={() => void triageQuery.refetch()}>
            Tentar novamente
          </Button>
        }
      />
    );
  }
  const triage = triageQuery.data;
  if (triage === undefined) {
    return <LoadingState message="Carregando o contrato..." />;
  }

  let content;
  if (triage.status.kind === "contract_registered") {
    content = (
      <EmptyState
        description="Este contrato já foi cadastrado."
        action={
          <Link to={CONTRACTS_PATH} className={CONTRACT_LINK_CLASSES}>
            Ver contratos
          </Link>
        }
      />
    );
  } else if (triage.contract === null) {
    // Only a contract triage carries a proposal.
    content = <EmptyState description="Este documento não é um contrato." />;
  } else {
    content = (
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
        <PdfPanel
          fileName={triage.fileName}
          pdf={pdfQuery.data}
          failed={pdfQuery.isError}
        />
        <ContractCheckForm
          client={apiClient}
          documentId={triage.id}
          proposal={triage.contract.proposal}
          hasAmendments={triage.contract.read.amendments.length > 0}
          matchedCustomer={
            triage.customer.status === "matched" ? triage.customer.match : null
          }
          renderCustomerSearch={(onChoose) => (
            <TriageCustomerSearch
              onChoose={(customer) =>
                onChoose({ code: customer.code, legalName: customer.legalName })
              }
            />
          )}
          onSaved={(number) => {
            void queryClient.invalidateQueries({
              queryKey: documentTriageQueryKeys.triage(triage.id),
            });
            void queryClient.invalidateQueries({
              queryKey: documentTriageQueryKeys.list,
            });
            void navigate(CONTRACTS_PATH, { state: { registered: number } });
          }}
          onDiscard={() => void navigate(triagePath)}
        />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="m-0 text-sm">{backLink}</p>
      <PageHeader
        title="Conferir o cadastro proposto pelo agente"
        subtitle={triage.fileName}
      />
      {content}
    </div>
  );
}
