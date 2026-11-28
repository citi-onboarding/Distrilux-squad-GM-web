import { useEffect } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";

import { reportError } from "@/shared/lib/report-error";

export function RouteErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : "An unexpected routing error occurred.";

  useEffect(() => {
    void reportError(error, { boundary: "router" });
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-4 py-16 sm:px-8">
      <div className="border-border bg-surface rounded-lg border p-6">
        <h1 className="text-ink text-2xl font-semibold">
          Something went wrong
        </h1>
        <p className="text-ink-muted mt-4 text-base">{message}</p>
        <Link
          className="text-brand-dark mt-6 inline-block text-base font-medium underline"
          to="/"
        >
          Return home
        </Link>
      </div>
    </main>
  );
}
