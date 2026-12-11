import { Link, useLocation } from "react-router-dom";

import { useErpSyncStatusQuery } from "@/features/erp-sync/api/erp-sync-queries";
import { StaleDataWarning } from "@/features/erp-sync/components/stale-data-warning";
import {
  useContractsQuery,
  useMarkNoticeHandledMutation,
} from "@/features/supply-contracts/api/supply-contracts-queries";
import { ContractAlerts } from "@/features/supply-contracts/components/contract-alerts";
import { ContractsTable } from "@/features/supply-contracts/components/contracts-table";
import { CONTRACT_LINK_CLASSES } from "@/features/supply-contracts/lib/contract-paths";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";

import { useApiClient } from "../api-client";
import { PORTAL_SECTION_ERP_RESOURCES } from "../portal-sections";

/** Contratos e avisos (S3-08): the manager's contracts and notice alerts. */
export function SupplyContractsPage() {
  const apiClient = useApiClient();
  const statusQuery = useErpSyncStatusQuery(apiClient);
  const listQuery = useContractsQuery(apiClient);
  const mark = useMarkNoticeHandledMutation(apiClient);
  const location = useLocation();
  const registered = (location.state as { registered?: unknown } | null)
    ?.registered;

  let content;
  if (listQuery.isError) {
    content = (
      <EmptyState
        description="Não foi possível carregar os contratos."
        action={
          <Button variant="primary" onClick={() => void listQuery.refetch()}>
            Tentar novamente
          </Button>
        }
      />
    );
  } else if (listQuery.data === undefined) {
    content = <LoadingState message="Carregando contratos..." />;
  } else {
    content = (
      <div className="flex min-w-0 flex-col gap-4">
        <ContractAlerts
          alerts={listQuery.data.alerts}
          marking={mark.isPending ? (mark.variables ?? null) : null}
          failed={mark.isError}
          onMark={(id) => mark.mutate(id)}
        />
        <ContractsTable rows={listQuery.data.contracts} />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StaleDataWarning
        status={statusQuery.data}
        resources={PORTAL_SECTION_ERP_RESOURCES.contratos}
      />
      <PageHeader
        title="Contratos e avisos"
        subtitle="Ordenados pela data limite de aviso mais próxima. Data limite = fim da vigência − aviso prévio."
        actions={
          <Link to="/importar" className={CONTRACT_LINK_CLASSES}>
            Cadastrar contrato pela triagem
          </Link>
        }
      />
      {typeof registered === "string" ? (
        <Banner tone="success" role="status">
          Contrato {registered} cadastrado.
        </Banner>
      ) : null}
      {content}
    </div>
  );
}
