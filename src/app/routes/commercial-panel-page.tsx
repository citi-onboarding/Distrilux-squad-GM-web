import { useSearchParams } from "react-router-dom";

import {
  useOverdueListQuery,
  usePanelWeekQuery,
} from "@/features/commercial-panel/api/commercial-panel-queries";
import { InvoicingTable } from "@/features/commercial-panel/components/invoicing-table";
import { OverdueList } from "@/features/commercial-panel/components/overdue-list";
import { WeekNavigation } from "@/features/commercial-panel/components/week-navigation";
import { WeekSummary } from "@/features/commercial-panel/components/week-summary";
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

function LoadProblem({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState
      description="Não foi possível carregar o painel."
      action={
        <Button variant="primary" onClick={onRetry}>
          Tentar novamente
        </Button>
      }
    />
  );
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

  const weekContent = weekQuery.isError ? (
    <LoadProblem onRetry={() => void weekQuery.refetch()} />
  ) : weekQuery.data === undefined ? (
    <LoadingState message="Carregando o painel..." />
  ) : (
    <div className="flex min-w-0 flex-col gap-5">
      <WeekNavigation
        label={formatWeekLabel(
          weekQuery.data.currentWeek.from,
          weekQuery.data.currentWeek.to,
        )}
        isCurrent={semana === null}
        onPrevious={() => goToWeek(shiftWeek(shownMonday, -1))}
        onNext={() => goToWeek(shiftWeek(shownMonday, 1))}
      />
      <WeekSummary
        week={weekQuery.data}
        onShowOverdue={() => change({ [TAB_PARAM]: OVERDUE_TAB })}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <InvoicingTable
          caption="Por vendedor"
          nameHeader="Vendedor"
          rows={weekQuery.data.bySeller.map((row) => ({
            name: row.sellerName,
            currentCents: row.currentCents,
            previousCents: row.previousCents,
          }))}
        />
        <InvoicingTable
          caption="Por estado"
          nameHeader="Estado"
          rows={weekQuery.data.byState.map((row) => ({
            name: row.state,
            currentCents: row.currentCents,
            previousCents: row.previousCents,
          }))}
        />
      </div>
    </div>
  );

  const overdueContent = overdueQuery.isError ? (
    <LoadProblem onRetry={() => void overdueQuery.refetch()} />
  ) : overdueQuery.data === undefined ? (
    <LoadingState message="Carregando o painel..." />
  ) : (
    <OverdueList
      list={overdueQuery.data}
      carteira={carteira}
      onCarteiraChange={(next) => change({ [PORTFOLIO_PARAM]: next })}
      profilePath={customerProfilePath}
    />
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
