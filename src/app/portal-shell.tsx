import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

import { AppShell } from "@/shared/ui/app-shell";
import type { SyncStatusState } from "@/shared/ui/sync-status";

export type PortalShellProps = {
  syncStatus?: SyncStatusState;
  syncedAt?: string;
  children: ReactNode;
};

export function PortalShell({
  syncStatus = "online",
  syncedAt = "21:40",
  children,
}: PortalShellProps) {
  const location = useLocation();

  return (
    <AppShell
      dateLabel="Terça-feira, 1 de dezembro de 2026"
      syncStatus={syncStatus}
      syncedAt={syncedAt}
      offlineNotice="O ERP está fora do ar. Você está vendo os últimos dados sincronizados; novas consultas serão tentadas automaticamente."
      navItems={[
        {
          id: "home",
          label: "Início",
          to: "/",
          active: location.pathname === "/",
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
          active: location.pathname === "/prototype/customer-profile",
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
          active: location.pathname === "/prototype/design-system",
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
      ]}
      user={{
        name: "Patrícia Lins",
        role: "Vendedora",
        initials: "PL",
      }}
    >
      {children}
    </AppShell>
  );
}
