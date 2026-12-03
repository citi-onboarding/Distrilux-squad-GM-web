import { useEffect } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";

import { reportError } from "@/shared/lib/report-error";
import { Card } from "@/shared/ui/card";

export function RouteErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : "Ocorreu um erro inesperado na navegação.";

  useEffect(() => {
    void reportError(error, { boundary: "router" });
  }, [error]);

  return (
    <main className="ds-canvas mx-auto flex min-h-screen w-full items-center justify-center px-4 py-16 sm:px-8">
      <Card
        className="ds-fade w-full max-w-[560px] p-10 text-center"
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
            <path d="M12 3l10 18H2z" />
            <path d="M12 10v5M12 18v.01" />
          </svg>
        </div>
        <h1 className="font-display text-ink-strong text-3xl font-bold">
          Algo deu errado
        </h1>
        <p className="text-ink-muted mt-3 text-sm leading-relaxed">{message}</p>
        <Link
          className="ds-btn-primary border-brand bg-brand text-ink-inverse hover:border-brand-hover hover:bg-brand-hover mt-6 inline-flex min-h-10 items-center justify-center rounded-md border px-5 text-sm font-bold no-underline transition-[background-color,border-color,box-shadow,transform]"
          to="/"
        >
          Voltar para o início
        </Link>
      </Card>
    </main>
  );
}
