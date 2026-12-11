import { useState } from "react";

import {
  useErpSyncRunsQuery,
  useErpSyncStatusQuery,
  useTriggerManualErpSyncMutation,
} from "@/features/erp-sync/api/erp-sync-queries";
import { SyncRunsList } from "@/features/erp-sync/components/sync-runs-list";
import { formatRecifeTime } from "@/features/erp-sync/lib/format-erp-sync";
import {
  manualSyncErrorFeedback,
  manualSyncSuccessFeedback,
  type ManualSyncFeedback,
} from "@/features/erp-sync/lib/format-manual-sync";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/page-header";

import { useApiClient } from "../api-client";

/** The Synchronization screen: today's ERP sync runs and manual incremental trigger. */
export function SyncRunsSection() {
  const apiClient = useApiClient();
  const statusQuery = useErpSyncStatusQuery(apiClient);
  const runsQuery = useErpSyncRunsQuery(apiClient);
  const triggerMutation = useTriggerManualErpSyncMutation(apiClient);
  const [feedback, setFeedback] = useState<ManualSyncFeedback | null>(null);

  const oldestSuccessAt = statusQuery.data?.oldestSuccessAt ?? null;
  const subtitle =
    oldestSuccessAt === null
      ? "Sincronizações de hoje com o ERP, das mais recentes para as mais antigas."
      : `Sincronizações de hoje com o ERP, das mais recentes para as mais antigas. Última sincronização concluída às ${formatRecifeTime(oldestSuccessAt)}.`;

  function handleSyncNow() {
    const previousSyncedAt = oldestSuccessAt;
    triggerMutation.mutate(undefined, {
      onSuccess: (result) => {
        setFeedback(manualSyncSuccessFeedback(result));
      },
      onError: (error) => {
        setFeedback(manualSyncErrorFeedback(error, previousSyncedAt));
      },
    });
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        kicker="Integração com o ERP"
        title="Sincronização com o ERP"
        subtitle={subtitle}
        actions={
          <Button
            variant="primary"
            loading={triggerMutation.isPending}
            onClick={handleSyncNow}
          >
            {triggerMutation.isPending
              ? "Sincronizando..."
              : "Sincronizar agora"}
          </Button>
        }
      />
      {feedback ? (
        <Banner tone={feedback.tone} role={feedback.role}>
          {feedback.message}
        </Banner>
      ) : null}
      <SyncRunsList
        runs={runsQuery.data}
        isLoading={runsQuery.isPending}
        isError={runsQuery.isError}
      />
    </div>
  );
}
