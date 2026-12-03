import { useQuery } from "@tanstack/react-query";

import { RolePlaceholderPage } from "@/features/auth/components/role-placeholder-page";
import {
  getHomeRouteForRole,
  PORTAL_ROLE_LABELS,
  type AuthenticatedUser,
  type PortalSectionId,
} from "@/features/auth/types/auth";
import {
  erpSyncRunsQueryOptions,
  erpSyncStatusQueryOptions,
} from "@/features/erp-sync/api/erp-sync-queries";
import { StaleDataWarning } from "@/features/erp-sync/components/stale-data-warning";
import { SyncRunsList } from "@/features/erp-sync/components/sync-runs-list";
import { PageHeader } from "@/shared/ui/page-header";

import { useApiClient } from "../api-client";
import {
  getPortalSectionCopy,
  PORTAL_SECTION_ERP_RESOURCES,
} from "../portal-sections";

export type PortalSectionPageProps = {
  sectionId: PortalSectionId;
  user: AuthenticatedUser;
};

function SyncRunsSection() {
  const apiClient = useApiClient();
  const runsQuery = useQuery(erpSyncRunsQueryOptions(apiClient));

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

export function PortalSectionPage({ sectionId, user }: PortalSectionPageProps) {
  const apiClient = useApiClient();
  // Shares the top bar's status query (same key), so no extra request.
  const statusQuery = useQuery(erpSyncStatusQueryOptions(apiClient));
  const copy = getPortalSectionCopy(sectionId, user);
  const isRoleHome = getHomeRouteForRole(user.papel) === `/${sectionId}`;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StaleDataWarning
        status={statusQuery.data}
        resources={PORTAL_SECTION_ERP_RESOURCES[sectionId]}
      />
      {sectionId === "sync" ? (
        <SyncRunsSection />
      ) : (
        <RolePlaceholderPage
          kicker={copy.kicker}
          title={copy.title}
          subtitle={copy.subtitle}
          badgeLabel={
            isRoleHome ? "Página inicial provisória" : "Área provisória"
          }
          userName={user.nome}
          roleLabel={PORTAL_ROLE_LABELS[user.papel]}
          vendedorErp={user.vendedorErp}
          summary={copy.summary}
          plannedItems={copy.plannedItems}
        />
      )}
    </div>
  );
}
