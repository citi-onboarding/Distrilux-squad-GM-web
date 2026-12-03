import { useErpSyncRunsQuery } from "@/features/erp-sync/api/erp-sync-queries";
import { SyncRunsList } from "@/features/erp-sync/components/sync-runs-list";
import { PageHeader } from "@/shared/ui/page-header";

import { useApiClient } from "../api-client";

/** The administrator's Synchronization screen: today's ERP sync runs. */
export function SyncRunsSection() {
  const apiClient = useApiClient();
  const runsQuery = useErpSyncRunsQuery(apiClient);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        kicker="Administração (TI)"
        title="Sincronização com o ERP"
        subtitle="Sincronizações de hoje com o ERP, das mais recentes para as mais antigas."
      />
      <SyncRunsList
        runs={runsQuery.data}
        isLoading={runsQuery.isPending}
        isError={runsQuery.isError}
      />
    </div>
  );
}
