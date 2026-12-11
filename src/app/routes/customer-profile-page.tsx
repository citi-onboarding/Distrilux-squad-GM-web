import { useState } from "react";
import { useParams } from "react-router-dom";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import {
  useCustomerCallsQuery,
  useCustomerRiskQuery,
} from "@/features/customer-risk/api/customer-risk-queries";
import { CallHistory } from "@/features/customer-risk/components/call-history";
import { RiskCard } from "@/features/customer-risk/components/risk-card";
import { useRecordCallFlow } from "@/features/customer-risk/components/use-record-call-flow";

import {
  useCustomerProfileQuery,
  useRefreshCustomerProfileMutation,
} from "@/features/customers/api/customers-queries";
import { CustomerLoadProblem } from "@/features/customers/components/customer-load-problem";
import { CustomerProfileView } from "@/features/customers/components/customer-profile-view";
import {
  customerRefreshErrorFeedback,
  customerRefreshSuccessFeedback,
  type CustomerRefreshFeedback,
} from "@/features/customers/lib/format-customer-refresh";
import { useErpSyncStatusQuery } from "@/features/erp-sync/api/erp-sync-queries";
import { StaleDataWarning } from "@/features/erp-sync/components/stale-data-warning";
import { ApiError } from "@/shared/lib/api/errors";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { LoadingState } from "@/shared/ui/loading-state";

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
  const refreshMutation = useRefreshCustomerProfileMutation(apiClient, code);
  const riskQuery = useCustomerRiskQuery(apiClient, code);
  const callsQuery = useCustomerCallsQuery(apiClient, code);
  const callFlow = useRecordCallFlow(apiClient);
  const [feedback, setFeedback] = useState<{
    code: string;
    value: CustomerRefreshFeedback;
  } | null>(null);
  const [reassignedCode, setReassignedCode] = useState<string | null>(null);
  // Sellers of the portfolio and managers record calls; finance only reads.
  const canRecord = user.papel === "VENDEDOR" || user.papel === "GERENTE";
  const activeFeedback = feedback?.code === code ? feedback.value : null;

  let content;
  if (reassignedCode === code) {
    content = (
      <CustomerLoadProblem message="Este registro é de outra carteira." />
    );
  } else if (profileQuery.isPending) {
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
    const handleRefresh = () => {
      const previousDataAsOf = profile.dataAsOf;
      refreshMutation.mutate(undefined, {
        onSuccess: (updated) => {
          setReassignedCode(null);
          setFeedback({
            code,
            value: customerRefreshSuccessFeedback(updated.dataAsOf),
          });
        },
        onError: (error) => {
          if (error instanceof ApiError && error.status === 403) {
            setFeedback(null);
            setReassignedCode(code);
            return;
          }
          setFeedback({
            code,
            value: customerRefreshErrorFeedback(error, previousDataAsOf),
          });
        },
      });
    };

    content = (
      <CustomerProfileView
        profile={profile}
        refreshAction={
          <Button
            variant="secondary"
            loading={refreshMutation.isPending}
            onClick={handleRefresh}
          >
            {refreshMutation.isPending ? "Atualizando..." : "Atualizar do ERP"}
          </Button>
        }
        refreshFeedback={
          activeFeedback ? (
            <Banner tone={activeFeedback.tone} role={activeFeedback.role}>
              {activeFeedback.message}
            </Banner>
          ) : null
        }
        followUp={
          <>
            <RiskCard data={riskQuery.data} failed={riskQuery.isError} />
            <CallHistory
              calls={callsQuery.data}
              failed={callsQuery.isError}
              canRecord={canRecord}
              onRecord={() => callFlow.open(profile)}
            />
          </>
        }
      />
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StaleDataWarning
        status={statusQuery.data}
        resources={PORTAL_SECTION_ERP_RESOURCES.clientes}
      />
      {content}
      {callFlow.element}
    </div>
  );
}
