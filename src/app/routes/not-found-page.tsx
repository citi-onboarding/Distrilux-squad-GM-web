import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-4 py-16 sm:px-8">
      <div className="border-border bg-surface rounded-lg border p-6">
        <p className="text-brand-dark text-sm font-medium">404</p>
        <h1 className="text-ink mt-2 text-2xl font-semibold">
          Página não encontrada
        </h1>
        <p className="text-ink-muted mt-4 text-base">
          A rota solicitada não existe.
        </p>
        <Link
          className="text-brand-dark mt-6 inline-block text-base font-medium underline"
          to="/"
        >
          Voltar para o início
        </Link>
      </div>
    </main>
  );
}
