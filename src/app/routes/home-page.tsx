import { Link } from "react-router-dom";

export function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-4 py-16 sm:px-8">
      <div className="border-border bg-surface max-w-3xl rounded-lg border p-6">
        <h1 className="text-ink text-2xl font-semibold tracking-tight">
          Distrilux
        </h1>
        <p className="text-ink-muted mt-4 text-base">
          Portal de pedidos no padrão do design system da DistriLux.
        </p>
        <Link
          className="bg-brand-dark text-ink-inverse mt-6 inline-flex min-h-10 items-center rounded-md px-4 text-base font-medium"
          to="/prototype/customer-profile"
        >
          Ver protótipo da ficha do cliente
        </Link>
      </div>
    </main>
  );
}
