import { Link, useNavigate } from "react-router-dom";

import {
  useCurrentUserQuery,
  useLogoutMutation,
} from "@/features/auth/api/auth-queries";
import { getHomeRouteForRole } from "@/features/auth/types/auth";
import { Card } from "@/shared/ui/card";

import { useApiClient } from "../api-client";
import { PortalShell } from "../portal-shell";

type NotFoundCardProps = {
  returnTo: string;
};

function NotFoundCard({ returnTo }: NotFoundCardProps) {
  return (
    <Card
      className="ds-fade w-full max-w-[560px] p-6 text-center sm:p-10"
      padding="none"
    >
      <div
        aria-hidden="true"
        className="bg-danger-subtle text-danger mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full"
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16v.01" />
        </svg>
      </div>
      <p className="text-brand font-mono text-xs font-bold tracking-[0.08em] uppercase">
        404
      </p>
      <h1 className="font-display text-ink-strong mt-2 text-2xl font-bold sm:text-3xl">
        Página não encontrada
      </h1>
      <p className="text-ink-muted mt-3 text-sm leading-relaxed">
        A rota solicitada não existe.
      </p>
      <Link
        className="ds-btn-primary border-brand bg-brand text-ink-inverse hover:border-brand-hover hover:bg-brand-hover mt-6 inline-flex min-h-10 items-center justify-center rounded-md border px-5 text-sm font-bold no-underline transition-[background-color,border-color,box-shadow,transform]"
        to={returnTo}
      >
        Voltar para o início
      </Link>
    </Card>
  );
}

export function NotFoundPage() {
  const apiClient = useApiClient();
  const navigate = useNavigate();
  const sessionQuery = useCurrentUserQuery(apiClient);
  const logoutMutation = useLogoutMutation(apiClient);

  const user = sessionQuery.data;

  function handleSignOut() {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        void navigate("/entrar", { replace: true });
      },
    });
  }

  if (user) {
    return (
      <PortalShell
        authenticatedUser={user}
        onSignOut={handleSignOut}
        signOutDisabled={logoutMutation.isPending}
      >
        <div className="mx-auto flex min-h-[60vh] w-full min-w-0 items-center justify-center py-8">
          <NotFoundCard returnTo={getHomeRouteForRole(user.papel)} />
        </div>
      </PortalShell>
    );
  }

  return (
    <main className="ds-canvas mx-auto flex min-h-screen w-full items-center justify-center overflow-x-clip px-4 py-12 sm:px-8 sm:py-16">
      <NotFoundCard returnTo="/" />
    </main>
  );
}
