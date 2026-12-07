import { RolePlaceholderPage } from "@/features/auth/components/role-placeholder-page";
import {
  getHomeRouteForRole,
  PORTAL_ROLE_LABELS,
  type AuthenticatedUser,
  type PortalSectionId,
} from "@/features/auth/types/auth";
import { useErpSyncStatusQuery } from "@/features/erp-sync/api/erp-sync-queries";
import { StaleDataWarning } from "@/features/erp-sync/components/stale-data-warning";

import { useApiClient } from "../api-client";
import {
  getPortalSectionAvailability,
  getPortalSectionCopy,
  PORTAL_SECTION_ERP_RESOURCES,
} from "../portal-sections";
import { SyncRunsSection } from "./sync-runs-section";

export type PortalSectionPageProps = {
  sectionId: PortalSectionId;
  user: AuthenticatedUser;
};

export function PortalSectionPage({ sectionId, user }: PortalSectionPageProps) {
  const apiClient = useApiClient();
  // Shares the top bar's status query (same key), so no extra request.
  const statusQuery = useErpSyncStatusQuery(apiClient);
  const copy = getPortalSectionCopy(sectionId, user);
  const isRoleHome = getHomeRouteForRole(user.papel) === `/${sectionId}`;
  const availability = getPortalSectionAvailability(sectionId, user.papel);
  const isSprint3 = availability.kind === "sprint3";

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <StaleDataWarning
        status={statusQuery.data}
        // A Sprint 3 area shows no ERP data yet, so it has nothing to warn about.
        resources={isSprint3 ? [] : PORTAL_SECTION_ERP_RESOURCES[sectionId]}
      />
      {sectionId === "sync" ? (
        <SyncRunsSection />
      ) : (
        <RolePlaceholderPage
          kicker={copy.kicker}
          title={copy.title}
          subtitle={copy.subtitle}
          badgeLabel={
            isSprint3
              ? "Chega na Sprint 3"
              : isRoleHome
                ? "Página inicial provisória"
                : "Área provisória"
          }
          upcoming={isSprint3 ? availability.description : undefined}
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
