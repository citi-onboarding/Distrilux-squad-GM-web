import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import {
  useRecordCallMutation,
  useRiskListQuery,
} from "@/features/customer-risk/api/customer-risk-queries";
import type { RiskListRow } from "@/features/customer-risk/api/customer-risk-schemas";
import { RecordCallDialog } from "@/features/customer-risk/components/record-call-dialog";
import { RiskTable } from "@/features/customer-risk/components/risk-table";
import {
  fewCasesNote,
  formatCalculatedAt,
  formatValidation,
} from "@/features/customer-risk/lib/risk-labels";
import { customerProfilePath } from "@/features/customers/lib/customer-paths";
import { useErpSyncStatusQuery } from "@/features/erp-sync/api/erp-sync-queries";
import { StaleDataWarning } from "@/features/erp-sync/components/stale-data-warning";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";
import { SelectField } from "@/shared/ui/select-field";
import { Toast } from "@/shared/ui/toast";

import { useApiClient } from "../api-client";
import { PORTAL_SECTION_ERP_RESOURCES } from "../portal-sections";

const PORTFOLIO_PARAM = "carteira";
const SEGMENT_PARAM = "segmento";
/** The API limit of the filters. */
const FILTER_MAX_LENGTH = 100;

function readFilter(value: string | null): string | null {
  const filter = (value ?? "").trim().slice(0, FILTER_MAX_LENGTH).trim();
  return filter === "" ? null : filter;
}

function options(
  all: string,
  values: readonly string[],
  chosen: string | null,
) {
  const unique = [...new Set([...values, ...(chosen ? [chosen] : [])])];
  return [
    { value: "", label: all },
    ...unique.map((value) => ({ value, label: value })),
  ];
}

export function CustomerRiskPage({ user }: { user: AuthenticatedUser }) {
  const apiClient = useApiClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const isSeller = user.papel === "VENDEDOR";
  // A seller's list is already one portfolio: their address filters are ignored.
  const filters = {
    carteira: isSeller ? null : readFilter(searchParams.get(PORTFOLIO_PARAM)),
    segmento: isSeller ? null : readFilter(searchParams.get(SEGMENT_PARAM)),
  };
  const statusQuery = useErpSyncStatusQuery(apiClient);
  const listQuery = useRiskListQuery(apiClient, filters);
  const recordCall = useRecordCallMutation(apiClient);
  const [calling, setCalling] = useState<RiskListRow | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function changeFilter(param: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value === "") next.delete(param);
    else next.set(param, value);
    setSearchParams(next);
  }

  const data = listQuery.data;
  const validation = data?.calculation.validation ?? null;
  const fewCases = validation ? fewCasesNote(validation.stopped) : null;

  let content;
  if (listQuery.isError) {
    content = (
      <EmptyState
        description="Não foi possível carregar os clientes em risco."
        action={
          <Button variant="primary" onClick={() => void listQuery.refetch()}>
            Tentar novamente
          </Button>
        }
      />
    );
  } else if (data === undefined) {
    content = <LoadingState message="Carregando clientes em risco..." />;
  } else {
    content = (
      <div className="flex min-w-0 flex-col gap-4">
        <div className="text-ink-muted flex flex-col gap-1 text-sm">
          <p className="m-0">
            {formatCalculatedAt(data.calculation.calculatedAt)}
          </p>
          {validation ? (
            <p className="m-0">{formatValidation(validation)}</p>
          ) : null}
          {fewCases ? <p className="text-ink-subtle m-0">{fewCases}</p> : null}
        </div>
        {isSeller ? null : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,260px)_minmax(0,220px)]">
            <SelectField
              label="Carteira"
              value={filters.carteira ?? ""}
              onChange={(value) => changeFilter(PORTFOLIO_PARAM, value)}
              options={options(
                "Todas as carteiras",
                data.sellers,
                filters.carteira,
              )}
            />
            <SelectField
              label="Segmento"
              value={filters.segmento ?? ""}
              onChange={(value) => changeFilter(SEGMENT_PARAM, value)}
              options={options(
                "Todos os segmentos",
                data.segments,
                filters.segmento,
              )}
            />
          </div>
        )}
        <RiskTable
          rows={data.customers}
          showSeller={!isSeller}
          emptyDescription={
            isSeller
              ? "Nenhum cliente em risco na sua carteira."
              : "Nenhum cliente em risco."
          }
          profilePath={customerProfilePath}
          onRecordCall={(row) => {
            recordCall.reset();
            setCalling(row);
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StaleDataWarning
        status={statusQuery.data}
        resources={PORTAL_SECTION_ERP_RESOURCES.risco}
      />
      <PageHeader
        title="Clientes em risco"
        subtitle={
          isSeller
            ? "Clientes da sua carteira com risco de deixar de comprar."
            : "Clientes com risco alto e médio de deixar de comprar, de todas as carteiras."
        }
      />
      {content}
      {calling ? (
        <RecordCallDialog
          key={calling.code}
          customerName={calling.legalName}
          saving={recordCall.isPending}
          failed={recordCall.isError}
          onClose={() => setCalling(null)}
          onSubmit={(call) =>
            recordCall.mutate(
              { code: calling.code, call },
              {
                onSuccess: () => {
                  setCalling(null);
                  setToast("Ligação registrada.");
                },
              },
            )
          }
        />
      ) : null}
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
