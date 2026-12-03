import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

import {
  getRoleNavigationItems,
  getUserInitials,
  isPortalNavItemActive,
  PORTAL_ROLE_LABELS,
  type AuthenticatedUser,
  type PortalSectionId,
} from "@/features/auth/types/auth";
import { erpSyncStatusQueryOptions } from "@/features/erp-sync/api/erp-sync-queries";
import { getSyncIndicator } from "@/features/erp-sync/lib/format-erp-sync";
import { AppShell, type AppShellNavItem } from "@/shared/ui/app-shell";
import type { SyncStatusState } from "@/shared/ui/sync-status";

import { useApiClient } from "./api-client";

export type PortalShellProps = {
  authenticatedUser?: AuthenticatedUser;
  onSignOut?: () => void;
  signOutDisabled?: boolean;
  /** Sample indicator for the prototype pages without a session. */
  syncStatus?: SyncStatusState;
  syncedAt?: string;
  children: ReactNode;
};

function renderSectionIcon(sectionId: PortalSectionId): ReactNode {
  const sharedProps = {
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (sectionId) {
    case "clientes":
      return (
        <svg {...sharedProps}>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" />
          <path d="M16 4.5a3.5 3.5 0 0 1 0 7" />
          <path d="M18 14.7c1.9.7 3.1 2.6 3.5 5.3" />
        </svg>
      );
    case "risco":
      return (
        <svg {...sharedProps}>
          <path d="M12 4 3 19h18L12 4Z" />
          <path d="M12 10v4" />
          <path d="M12 17h.01" />
        </svg>
      );
    case "importar":
      return (
        <svg {...sharedProps}>
          <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Z" />
          <path d="M14 3v5h5" />
          <path d="M12 17v-5" />
          <path d="m9.5 14.5 2.5-2.5 2.5 2.5" />
        </svg>
      );
    case "pedidos":
      return (
        <svg {...sharedProps}>
          <rect x="5" y="4" width="14" height="17" rx="2" />
          <path d="M9 4V3h6v1" />
          <path d="M9 10h6M9 14h6M9 18h4" />
        </svg>
      );
    case "painel":
      return (
        <svg {...sharedProps}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "contratos":
      return (
        <svg {...sharedProps}>
          <path d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
          <path d="M9 8h6" />
          <path d="M9 12h6" />
          <path d="m9 16 1.5 1.5L14 14" />
        </svg>
      );
    case "fila":
      return (
        <svg {...sharedProps}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 10h18" />
          <path d="M7 15h4" />
        </svg>
      );
    case "usuarios":
      return (
        <svg {...sharedProps}>
          <path d="M12 3l7 4v5c0 4.5-3 8.2-7 9-4-.8-7-4.5-7-9V7l7-4Z" />
          <path d="M9.5 12l2 2 3.5-4" />
        </svg>
      );
    case "carga":
      return (
        <svg {...sharedProps}>
          <ellipse cx="12" cy="6" rx="7" ry="3" />
          <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
          <path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
        </svg>
      );
    case "sync":
      return (
        <svg {...sharedProps}>
          <path d="M20 11a8 8 0 0 0-14.5-4.5L4 8" />
          <path d="M4 3v5h5" />
          <path d="M4 13a8 8 0 0 0 14.5 4.5L20 16" />
          <path d="M20 21v-5h-5" />
        </svg>
      );
  }
}

function buildAuthenticatedNavItems(
  user: AuthenticatedUser,
  currentPath: string,
): AppShellNavItem[] {
  return getRoleNavigationItems(user.papel).map((item) => ({
    id: item.id,
    label: item.label,
    to: item.to,
    active: isPortalNavItemActive(item.to, currentPath),
    icon: renderSectionIcon(item.id),
  }));
}

function buildPrototypeNavItems(currentPath: string): AppShellNavItem[] {
  return [
    {
      id: "home",
      label: "Entrar",
      to: "/entrar",
      active: currentPath === "/entrar",
      icon: renderSectionIcon("painel"),
    },
    {
      id: "customer-profile",
      label: "Ficha do cliente",
      to: "/prototype/customer-profile",
      active: currentPath === "/prototype/customer-profile",
      icon: renderSectionIcon("clientes"),
    },
    {
      id: "design-system",
      label: "Design system",
      to: "/prototype/design-system",
      active: currentPath === "/prototype/design-system",
      badge: "Novo",
      icon: renderSectionIcon("pedidos"),
    },
  ];
}

type SyncStatusProps = { syncStatus?: SyncStatusState; syncedAt?: string };

// No indicator at all when the status could not be loaded (no wrong time).
function toSyncStatusProps(
  indicator: ReturnType<typeof getSyncIndicator>,
): SyncStatusProps {
  if (!indicator) return {};
  if (indicator.status === "pending") return { syncStatus: "pending" };
  return { syncStatus: indicator.status, syncedAt: indicator.syncedAt };
}

export function PortalShell({
  authenticatedUser,
  onSignOut,
  signOutDisabled = false,
  syncStatus = "online",
  syncedAt = "21:40",
  children,
}: PortalShellProps) {
  const location = useLocation();
  const apiClient = useApiClient();
  // Signed-in screens show the real ERP synchronization state.
  const statusQuery = useQuery({
    ...erpSyncStatusQueryOptions(apiClient),
    enabled: Boolean(authenticatedUser),
  });
  const syncProps = authenticatedUser
    ? toSyncStatusProps(getSyncIndicator(statusQuery.data))
    : { syncStatus, syncedAt };

  const navItems = authenticatedUser
    ? buildAuthenticatedNavItems(authenticatedUser, location.pathname)
    : buildPrototypeNavItems(location.pathname);

  const shellUser = authenticatedUser
    ? {
        name: authenticatedUser.nome,
        role: PORTAL_ROLE_LABELS[authenticatedUser.papel],
        initials: getUserInitials(authenticatedUser.nome),
        onSignOut,
        signOutDisabled,
      }
    : {
        name: "Patrícia Lins",
        role: "Vendedora",
        initials: "PL",
      };

  return (
    <AppShell
      dateLabel="Terça-feira, 1 de dezembro de 2026"
      {...syncProps}
      offlineNotice="O ERP está fora do ar. Você está vendo os últimos dados sincronizados; novas consultas serão tentadas automaticamente."
      navItems={navItems}
      user={shellUser}
    >
      {children}
    </AppShell>
  );
}
