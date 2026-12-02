import type { ReactNode } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import {
  useCurrentUserQuery,
  useLogoutMutation,
} from "@/features/auth/api/auth-queries";
import { AccessDeniedView } from "@/features/auth/components/access-denied-view";
import {
  getHomeRouteForRole,
  hasRequiredRole,
  type AuthenticatedUser,
  type UserRole,
} from "@/features/auth/types/auth";
import { Spinner } from "@/shared/ui/spinner";

import { useApiClient } from "./api-client";
import { PortalShell } from "./portal-shell";

function SessionLoadingView() {
  return (
    <main className="ds-canvas flex min-h-screen items-center justify-center px-4">
      <div
        role="status"
        className="border-border bg-surface text-ink-secondary flex items-center gap-3 rounded-xl border px-6 py-4 text-sm font-medium"
      >
        <Spinner size="sm" />
        <span>Verificando sessão...</span>
      </div>
    </main>
  );
}

export function RootRedirectRoute() {
  const apiClient = useApiClient();
  const sessionQuery = useCurrentUserQuery(apiClient);

  if (sessionQuery.isPending) {
    return <SessionLoadingView />;
  }

  if (sessionQuery.data) {
    return (
      <Navigate to={getHomeRouteForRole(sessionQuery.data.papel)} replace />
    );
  }

  return <Navigate to="/entrar" replace />;
}

export type PublicOnlyLoginRouteProps = {
  children: ReactNode;
};

export function PublicOnlyLoginRoute({ children }: PublicOnlyLoginRouteProps) {
  const apiClient = useApiClient();
  const sessionQuery = useCurrentUserQuery(apiClient);

  if (sessionQuery.isPending) {
    return <SessionLoadingView />;
  }

  if (sessionQuery.data) {
    return (
      <Navigate to={getHomeRouteForRole(sessionQuery.data.papel)} replace />
    );
  }

  return <>{children}</>;
}

export type ProtectedRoleRouteProps = {
  allowedRoles: readonly UserRole[];
  children: (user: AuthenticatedUser) => ReactNode;
};

export function ProtectedRoleRoute({
  allowedRoles,
  children,
}: ProtectedRoleRouteProps) {
  const apiClient = useApiClient();
  const navigate = useNavigate();
  const sessionQuery = useCurrentUserQuery(apiClient);
  const logoutMutation = useLogoutMutation(apiClient);

  if (sessionQuery.isPending) {
    return <SessionLoadingView />;
  }

  const user = sessionQuery.data;

  if (!user) {
    return <Navigate to="/entrar" replace />;
  }

  function handleSignOut() {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        void navigate("/entrar", { replace: true });
      },
    });
  }

  if (!hasRequiredRole(user, allowedRoles)) {
    return (
      <PortalShell
        authenticatedUser={user}
        onSignOut={handleSignOut}
        signOutDisabled={logoutMutation.isPending}
      >
        <AccessDeniedView homeRoute={getHomeRouteForRole(user.papel)} />
      </PortalShell>
    );
  }

  return (
    <PortalShell
      authenticatedUser={user}
      onSignOut={handleSignOut}
      signOutDisabled={logoutMutation.isPending}
    >
      {children(user)}
    </PortalShell>
  );
}
