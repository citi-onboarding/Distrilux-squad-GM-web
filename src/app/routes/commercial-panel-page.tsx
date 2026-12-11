import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";

import {
  useOverdueListQuery,
  usePanelWeekQuery,
} from "@/features/commercial-panel/api/commercial-panel-queries";
import { InvoicingTable } from "@/features/commercial-panel/components/invoicing-table";
import { OverdueList } from "@/features/commercial-panel/components/overdue-list";
import { WeekNavigation } from "@/features/commercial-panel/components/week-navigation";
import { WeekSummary } from "@/features/commercial-panel/components/week-summary";
import { invoicingRows } from "@/features/commercial-panel/lib/invoicing-rows";
import {
  currentMonday,
  formatDataTime,
  formatWeekLabel,
  readRequestedWeek,
  shiftWeek,
} from "@/features/commercial-panel/lib/panel-week";
import { customerProfilePath } from "@/features/customers/lib/customer-paths";
import { useErpSyncStatusQuery } from "@/features/erp-sync/api/erp-sync-queries";
import { StaleDataWarning } from "@/features/erp-sync/components/stale-data-warning";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs } from "@/shared/ui/tabs";

import { useApiClient } from "../api-client";
import { PORTAL_SECTION_ERP_RESOURCES } from "../portal-sections";

const WEEK_PARAM = "semana";
const TAB_PARAM = "aba";
const OVERDUE_TAB = "atrasos";
const PORTFOLIO_PARAM = "carteira";
/** The API limit of `vendedor`. */
const PORTFOLIO_MAX_LENGTH = 100;

type PanelTab = "semana" | "atrasos";

function readPortfolio(value: string | null): string | null {
  const portfolio = (value ?? "").trim().slice(0, PORTFOLIO_MAX_LENGTH).trim();
  return portfolio === "" ? null : portfolio;
}

/** A tab's failure, loading, or content, in that order. */
function PanelTabState<TData>({
  query,
  children,
}: {
  query: { isError: boolean; data: TData | undefined; refetch: () => unknown };
  children: (data: TData) => ReactNode;
}) {
  if (query.isError) {
    return (
      <EmptyState
        description="Não foi possível carregar o painel."
        action={
          <Button variant="primary" onClick={() => void query.refetch()}>
            Tentar novamente
          </Button>
        }
      />
    );
  }
  if (query.data === undefined) {
    return <LoadingState message="Carregando o painel..." />;
  }
  return <>{children(query.data)}</>;
}

export function CommercialPanelPage() {
  const apiClient = useApiClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const now = new Date();
  const semana = readRequestedWeek(searchParams.get(WEEK_PARAM), now);
  const tab: PanelTab =
    searchParams.get(TAB_PARAM) === OVERDUE_TAB ? "atrasos" : "semana";
  const carteira = readPortfolio(searchParams.get(PORTFOLIO_PARAM));

  const statusQuery = useErpSyncStatusQuery(apiClient);
  const weekQuery = usePanelWeekQuery(apiClient, semana, {
    enabled: tab === "semana",
  });
  const overdueQuery = useOverdueListQuery(apiClient, carteira, {
    enabled: tab === "atrasos",
  });

  function change(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next);
  }

  function goToWeek(monday: string) {
    change({
      [WEEK_PARAM]: monday < currentMonday(new Date()) ? monday : null,
    });
  }

  const shownMonday = semana ?? currentMonday(now);
  const dataAsOf =
    tab === "semana" ? weekQuery.data?.dataAsOf : overdueQuery.data?.dataAsOf;

  const weekContent = (
    <PanelTabState query={weekQuery}>
      {(week) => {
        const rows = invoicingRows(week);
        return (
          <div className="flex min-w-0 flex-col gap-5">
            <WeekNavigation
              label={formatWeekLabel(
                week.currentWeek.from,
                week.currentWeek.to,
              )}
              isCurrent={semana === null}
              onPrevious={() => goToWeek(shiftWeek(shownMonday, -1))}
              onNext={() => goToWeek(shiftWeek(shownMonday, 1))}
            />
            <WeekSummary
              week={week}
              onShowOverdue={() => change({ [TAB_PARAM]: OVERDUE_TAB })}
            />
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <InvoicingTable
                caption="Por vendedor"
                nameHeader="Vendedor"
                rows={rows.bySeller}
              />
              <InvoicingTable
                caption="Por estado"
                nameHeader="Estado"
                rows={rows.byState}
              />
            </div>
          </div>
        );
      }}
    </PanelTabState>
  );

  const overdueContent = (
    <PanelTabState query={overdueQuery}>
      {(list) => (
        <OverdueList
          list={list}
          carteira={carteira}
          onCarteiraChange={(next) => change({ [PORTFOLIO_PARAM]: next })}
          profilePath={customerProfilePath}
        />
      )}
    </PanelTabState>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StaleDataWarning
        status={statusQuery.data}
        resources={PORTAL_SECTION_ERP_RESOURCES.painel}
      />
      <PageHeader
        title="Painel do comercial"
        subtitle={dataAsOf === undefined ? undefined : formatDataTime(dataAsOf)}
      />
      <Tabs
        ariaLabel="Seções do painel"
        activeId={tab}
        onChange={(id) =>
          change({ [TAB_PARAM]: id === OVERDUE_TAB ? OVERDUE_TAB : null })
        }
        items={[
          { id: "semana", label: "Semana", content: weekContent },
          {
            id: OVERDUE_TAB,
            label: "Clientes em atraso",
            content: overdueContent,
          },
        ]}
      />
    </div>
  );
}
