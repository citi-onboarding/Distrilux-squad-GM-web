import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";

import {
  useMonthlyInvoicingQuery,
  useOverdueListQuery,
  usePanelWeekQuery,
} from "@/features/commercial-panel/api/commercial-panel-queries";
import { InvoicingTable } from "@/features/commercial-panel/components/invoicing-table";
import { MonthlyChart } from "@/features/commercial-panel/components/monthly-chart";
import { MonthlyTable } from "@/features/commercial-panel/components/monthly-table";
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
const MONTHLY_TAB = "evolucao";
const PORTFOLIO_PARAM = "carteira";
/** The API limit of `vendedor`. */
const PORTFOLIO_MAX_LENGTH = 100;

type PanelTab = "semana" | typeof OVERDUE_TAB | typeof MONTHLY_TAB;

function readTab(value: string | null): PanelTab {
  return value === OVERDUE_TAB || value === MONTHLY_TAB ? value : "semana";
}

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
  const tab = readTab(searchParams.get(TAB_PARAM));
  const carteira = readPortfolio(searchParams.get(PORTFOLIO_PARAM));

  const statusQuery = useErpSyncStatusQuery(apiClient);
  const weekQuery = usePanelWeekQuery(apiClient, semana, {
    enabled: tab === "semana",
  });
  const overdueQuery = useOverdueListQuery(apiClient, carteira, {
    enabled: tab === OVERDUE_TAB,
  });
  const monthlyQuery = useMonthlyInvoicingQuery(apiClient, {
    enabled: tab === MONTHLY_TAB,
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
  const dataAsOf = {
    semana: weekQuery.data?.dataAsOf,
    [OVERDUE_TAB]: overdueQuery.data?.dataAsOf,
    [MONTHLY_TAB]: monthlyQuery.data?.dataAsOf,
  }[tab];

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

  const monthlyContent = (
    <PanelTabState query={monthlyQuery}>
      {(monthly) => (
        <div className="flex min-w-0 flex-col gap-5">
          <p className="text-ink m-0 text-sm">
            Faturamento por mês, de janeiro de 2025 até o mês atual.
          </p>
          <MonthlyChart months={monthly.months} />
          <p className="text-ink-muted m-0 text-[13px]">
            Um título que está no histórico e no ERP conta uma vez, pelo ERP.
          </p>
          <MonthlyTable months={monthly.months} />
        </div>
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
        onChange={(id) => {
          const next = readTab(id);
          change({ [TAB_PARAM]: next === "semana" ? null : next });
        }}
        items={[
          { id: "semana", label: "Semana", content: weekContent },
          {
            id: OVERDUE_TAB,
            label: "Clientes em atraso",
            content: overdueContent,
          },
          {
            id: MONTHLY_TAB,
            label: "Evolução mensal",
            content: monthlyContent,
          },
        ]}
      />
    </div>
  );
}
