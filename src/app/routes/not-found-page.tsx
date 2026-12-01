import { Link } from "react-router-dom";

import { Card } from "@/shared/ui/card";

export function NotFoundPage() {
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
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16v.01" />
          </svg>
        </div>
        <p className="text-brand font-mono text-xs font-bold tracking-[0.08em] uppercase">
          404
        </p>
        <h1 className="font-display text-ink-strong mt-2 text-3xl font-bold">
          Página não encontrada
        </h1>
        <p className="text-ink-muted mt-3 text-sm leading-relaxed">
          A rota solicitada não existe.
        </p>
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
