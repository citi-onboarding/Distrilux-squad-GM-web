import { useParams } from "react-router-dom";

import { useCustomerProfileQuery } from "@/features/customers/api/customers-queries";
import { CustomerLoadProblem } from "@/features/customers/components/customer-load-problem";
import { CustomerProfileView } from "@/features/customers/components/customer-profile-view";
import { useErpSyncStatusQuery } from "@/features/erp-sync/api/erp-sync-queries";
import { StaleDataWarning } from "@/features/erp-sync/components/stale-data-warning";
import { ApiError } from "@/shared/lib/api/errors";
import { LoadingState } from "@/shared/ui/loading-state";

import { useApiClient } from "../api-client";
import { PORTAL_SECTION_ERP_RESOURCES } from "../portal-sections";

function refusalMessage(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  if (error.status === 403) return "Este registro é de outra carteira.";
  if (error.status === 404) return "Cliente não encontrado.";
  return null;
}

export function CustomerProfilePage() {
  const { code = "" } = useParams();
  const apiClient = useApiClient();
  const statusQuery = useErpSyncStatusQuery(apiClient);
  const profileQuery = useCustomerProfileQuery(apiClient, code);

  let content;
  if (profileQuery.isPending) {
    content = <LoadingState message="Carregando cliente..." />;
  } else if (profileQuery.isError) {
    const refusal = refusalMessage(profileQuery.error);
    content =
      refusal === null ? (
        <CustomerLoadProblem
          message="Não foi possível carregar este cliente."
          retry={() => void profileQuery.refetch()}
        />
      ) : (
        <CustomerLoadProblem message={refusal} />
      );
  } else {
    content = <CustomerProfileView profile={profileQuery.data} />;
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StaleDataWarning
        status={statusQuery.data}
        resources={PORTAL_SECTION_ERP_RESOURCES.clientes}
      />
      {content}
    </div>
  );
}
