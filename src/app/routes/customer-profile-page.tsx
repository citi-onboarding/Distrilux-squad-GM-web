import { useState } from "react";
import { useParams } from "react-router-dom";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import {
  useCustomerCallsQuery,
  useCustomerRiskQuery,
  useRecordCallMutation,
} from "@/features/customer-risk/api/customer-risk-queries";
import { CallHistory } from "@/features/customer-risk/components/call-history";
import { RecordCallDialog } from "@/features/customer-risk/components/record-call-dialog";
import { RiskCard } from "@/features/customer-risk/components/risk-card";

import { useCustomerProfileQuery } from "@/features/customers/api/customers-queries";
import { CustomerLoadProblem } from "@/features/customers/components/customer-load-problem";
import { CustomerProfileView } from "@/features/customers/components/customer-profile-view";
import { useErpSyncStatusQuery } from "@/features/erp-sync/api/erp-sync-queries";
import { StaleDataWarning } from "@/features/erp-sync/components/stale-data-warning";
import { ApiError } from "@/shared/lib/api/errors";
import { LoadingState } from "@/shared/ui/loading-state";
import { Toast } from "@/shared/ui/toast";

import { useApiClient } from "../api-client";
import { PORTAL_SECTION_ERP_RESOURCES } from "../portal-sections";

function refusalMessage(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  if (error.status === 403) return "Este registro é de outra carteira.";
  if (error.status === 404) return "Cliente não encontrado.";
  return null;
}

export function CustomerProfilePage({ user }: { user: AuthenticatedUser }) {
  const { code = "" } = useParams();
  const apiClient = useApiClient();
  const statusQuery = useErpSyncStatusQuery(apiClient);
  const profileQuery = useCustomerProfileQuery(apiClient, code);
  const riskQuery = useCustomerRiskQuery(apiClient, code);
  const callsQuery = useCustomerCallsQuery(apiClient, code);
  const recordCall = useRecordCallMutation(apiClient);
  const [calling, setCalling] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // Sellers of the portfolio and managers record calls; finance only reads.
  const canRecord = user.papel === "VENDEDOR" || user.papel === "GERENTE";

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
    const profile = profileQuery.data;
    content = (
      <>
        <CustomerProfileView
          profile={profile}
          followUp={
            <>
              <RiskCard data={riskQuery.data} failed={riskQuery.isError} />
              <CallHistory
                calls={callsQuery.data}
                failed={callsQuery.isError}
                canRecord={canRecord}
                onRecord={() => {
                  recordCall.reset();
                  setCalling(true);
                }}
              />
            </>
          }
        />
        {calling ? (
          <RecordCallDialog
            customerName={profile.legalName}
            saving={recordCall.isPending}
            failed={recordCall.isError}
            onClose={() => setCalling(false)}
            onSubmit={(call) =>
              recordCall.mutate(
                { code: profile.code, call },
                {
                  onSuccess: () => {
                    setCalling(false);
                    setToast("Ligação registrada.");
                  },
                },
              )
            }
          />
        ) : null}
      </>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StaleDataWarning
        status={statusQuery.data}
        resources={PORTAL_SECTION_ERP_RESOURCES.clientes}
      />
      {content}
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
