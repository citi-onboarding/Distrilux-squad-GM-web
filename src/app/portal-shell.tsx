import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

import {
  getUserInitials,
  hasRequiredRole,
  PORTAL_ROLE_LABELS,
  PORTAL_ROUTE_PERMISSIONS,
  type AuthenticatedUser,
} from "@/features/auth/types/auth";
import { AppShell, type AppShellNavItem } from "@/shared/ui/app-shell";
import type { SyncStatusState } from "@/shared/ui/sync-status";

export type PortalShellProps = {
  authenticatedUser?: AuthenticatedUser;
  onSignOut?: () => void;
  signOutDisabled?: boolean;
  syncStatus?: SyncStatusState;
  syncedAt?: string;
  children: ReactNode;
};

function buildAuthenticatedNavItems(
  user: AuthenticatedUser,
  currentPath: string,
): AppShellNavItem[] {
  const items: AppShellNavItem[] = [];

  if (hasRequiredRole(user, PORTAL_ROUTE_PERMISSIONS["/admin"])) {
    items.push({
      id: "admin",
      label: "Administração",
      to: "/admin",
      active: currentPath === "/admin",
      icon: (
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3l7 4v5c0 4.5-3 8.2-7 9-4-.8-7-4.5-7-9V7l7-4z" />
          <path d="M9.5 12l2 2 3.5-4" />
        </svg>
      ),
    });
  }

  if (hasRequiredRole(user, PORTAL_ROUTE_PERMISSIONS["/painel"])) {
    items.push({
      id: "painel",
      label: "Painel",
      to: "/painel",
      active: currentPath === "/painel",
      icon: (
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      ),
    });
  }

  if (hasRequiredRole(user, PORTAL_ROUTE_PERMISSIONS["/clientes"])) {
    items.push({
      id: "clientes",
      label: "Clientes",
      to: "/clientes",
      active: currentPath === "/clientes",
      icon: (
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" />
          <path d="M16 4.5a3.5 3.5 0 0 1 0 7" />
          <path d="M18 14.7c1.9.7 3.1 2.6 3.5 5.3" />
        </svg>
      ),
    });
  }

  if (hasRequiredRole(user, PORTAL_ROUTE_PERMISSIONS["/financeiro"])) {
    items.push({
      id: "financeiro",
      label: "Financeiro",
      to: "/financeiro",
      active: currentPath === "/financeiro",
      icon: (
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 10h18" />
          <path d="M7 15h4" />
        </svg>
      ),
    });
  }

  return items;
}

function buildPrototypeNavItems(currentPath: string): AppShellNavItem[] {
  return [
    {
      id: "home",
      label: "Entrar",
      to: "/entrar",
      active: currentPath === "/entrar",
      icon: (
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      ),
    },
    {
      id: "customer-profile",
      label: "Ficha do cliente",
      to: "/prototype/customer-profile",
      active: currentPath === "/prototype/customer-profile",
      icon: (
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" />
          <path d="M16 4.5a3.5 3.5 0 0 1 0 7" />
          <path d="M18 14.7c1.9.7 3.1 2.6 3.5 5.3" />
        </svg>
      ),
    },
    {
      id: "design-system",
      label: "Design system",
      to: "/prototype/design-system",
      active: currentPath === "/prototype/design-system",
      badge: "Novo",
      icon: (
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="5" y="4" width="14" height="17" rx="2" />
          <path d="M9 4V3h6v1" />
          <path d="M9 10h6M9 14h6M9 18h4" />
        </svg>
      ),
    },
  ];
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
      syncStatus={syncStatus}
      syncedAt={syncedAt}
      offlineNotice="O ERP está fora do ar. Você está vendo os últimos dados sincronizados; novas consultas serão tentadas automaticamente."
      navItems={navItems}
      user={shellUser}
    >
      {children}
    </AppShell>
  );
}
