import { RolePlaceholderPage } from "@/features/auth/components/role-placeholder-page";
import {
  getHomeRouteForRole,
  PORTAL_ROLE_LABELS,
  type AuthenticatedUser,
  type PortalSectionId,
} from "@/features/auth/types/auth";

import { getPortalSectionCopy } from "../portal-sections";

export type PortalSectionPageProps = {
  sectionId: PortalSectionId;
  user: AuthenticatedUser;
};

export function PortalSectionPage({ sectionId, user }: PortalSectionPageProps) {
  const copy = getPortalSectionCopy(sectionId, user);
  const isRoleHome = getHomeRouteForRole(user.papel) === `/${sectionId}`;

  return (
    <RolePlaceholderPage
      kicker={copy.kicker}
      title={copy.title}
      subtitle={copy.subtitle}
      badgeLabel={isRoleHome ? "Página inicial provisória" : "Área provisória"}
      userName={user.nome}
      roleLabel={PORTAL_ROLE_LABELS[user.papel]}
      vendedorErp={user.vendedorErp}
      summary={copy.summary}
      plannedItems={copy.plannedItems}
    />
  );
}
