import type { ReactNode } from "react";
import {
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  useCurrentUserQuery,
  useLogoutMutation,
} from "@/features/auth/api/auth-queries";
import { AccessDeniedView } from "@/features/auth/components/access-denied-view";
import {
  buildSignInPath,
  RETURN_ROUTE_PARAM,
  resolveSignInDestination,
} from "@/features/auth/lib/return-route";
import {
  getHomeRouteForRole,
  hasRequiredRole,
  type AuthenticatedUser,
  type UserRole,
} from "@/features/auth/types/auth";
import { LoadingState } from "@/shared/ui/loading-state";

import { useApiClient } from "./api-client";
import { PortalShell } from "./portal-shell";

function SessionLoadingView() {
  return <LoadingState variant="page" message="Verificando sessão..." />;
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
  const [searchParams] = useSearchParams();

  if (sessionQuery.isPending) {
    return <SessionLoadingView />;
  }

  if (sessionQuery.data) {
    return (
      <Navigate
        to={resolveSignInDestination(
          sessionQuery.data.papel,
          searchParams.get(RETURN_ROUTE_PARAM),
        )}
        replace
      />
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
  const location = useLocation();
  const sessionQuery = useCurrentUserQuery(apiClient);
  const logoutMutation = useLogoutMutation(apiClient);

  if (sessionQuery.isPending) {
    return <SessionLoadingView />;
  }

  const user = sessionQuery.data;

  if (!user) {
    // Sair is deliberate: it never remembers the screen. An ended session
    // (or a signed-out visit) keeps it, to return there after sign-in.
    const signingOut = logoutMutation.isPending || logoutMutation.isSuccess;
    return (
      <Navigate
        to={signingOut ? "/entrar" : buildSignInPath(location)}
        replace
      />
    );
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
