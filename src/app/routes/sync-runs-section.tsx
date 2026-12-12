import { useCallback, useState } from "react";

import {
  useErpSyncRunsQuery,
  useErpSyncStatusQuery,
  useTriggerManualErpSyncMutation,
} from "@/features/erp-sync/api/erp-sync-queries";
import { triggerErpSyncProblemSchema } from "@/features/erp-sync/api/erp-sync-schemas";
import { CooldownRing } from "@/features/erp-sync/components/cooldown-ring";
import { SyncCables } from "@/features/erp-sync/components/sync-cables";
import { SyncRunsList } from "@/features/erp-sync/components/sync-runs-list";
import { formatRecifeTime } from "@/features/erp-sync/lib/format-erp-sync";
import {
  manualSyncErrorFeedback,
  manualSyncSuccessFeedback,
  type ManualSyncFeedback,
} from "@/features/erp-sync/lib/format-manual-sync";
import { ApiError } from "@/shared/lib/api/errors";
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
  // A 429 with retryAfterAt keeps the trigger closed until then.
  const [cooldown, setCooldown] = useState<{
    startedAt: number;
    endsAt: number;
  } | null>(null);
  const endCooldown = useCallback(() => setCooldown(null), []);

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
        if (error instanceof ApiError && error.status === 429) {
          const problem = triggerErpSyncProblemSchema.safeParse(error.body);
          const endsAt = problem.success
            ? Date.parse(problem.data.retryAfterAt ?? "")
            : Number.NaN;
          if (endsAt > Date.now()) {
            setCooldown({ startedAt: Date.now(), endsAt });
          }
        }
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
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <Button
              variant="primary"
              loading={triggerMutation.isPending}
              disabled={cooldown !== null}
              aria-describedby={cooldown ? "sync-cooldown" : undefined}
              onClick={handleSyncNow}
            >
              {triggerMutation.isPending
                ? "Sincronizando..."
                : "Sincronizar agora"}
            </Button>
            {cooldown ? (
              <span
                id="sync-cooldown"
                className="text-ink-muted flex items-center gap-2 text-[13px]"
              >
                <CooldownRing
                  startedAt={cooldown.startedAt}
                  endsAt={cooldown.endsAt}
                  onDone={endCooldown}
                />
                Liberado às{" "}
                {formatRecifeTime(new Date(cooldown.endsAt).toISOString())}
              </span>
            ) : null}
          </div>
        }
      />
      {feedback ? (
        <Banner tone={feedback.tone} role={feedback.role}>
          {feedback.message}
        </Banner>
      ) : null}
      {statusQuery.data ? (
        <SyncCables
          status={statusQuery.data}
          syncing={triggerMutation.isPending}
          lastRun={runsQuery.data?.[0] ?? null}
        />
      ) : null}
      <SyncRunsList
        runs={runsQuery.data}
        isLoading={runsQuery.isPending}
        isError={runsQuery.isError}
      />
    </div>
  );
}
