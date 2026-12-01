import { Link } from "react-router-dom";

import { BrandMark } from "@/shared/ui/brand-mark";
import { Card } from "@/shared/ui/card";

export function HomePage() {
  return (
    <main className="ds-canvas flex min-h-screen flex-wrap">
      <section className="bg-background-deep text-ink-strong relative flex flex-[1_1_440px] flex-col justify-between gap-12 overflow-hidden px-6 py-12 sm:px-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(circle at 80% 75%, rgba(242, 183, 5, 0.24), rgba(242, 183, 5, 0) 48%), radial-gradient(circle at 0% 0%, rgba(28, 78, 156, 0.4), rgba(28, 78, 156, 0) 60%)",
          }}
        />

        <div className="relative z-10">
          <BrandMark
            size="md"
            subtitle="Distribuidora de materiais elétricos"
          />
        </div>

        <div className="relative z-10 max-w-[540px]">
          <div className="bg-brand mb-6 h-1 w-12 rounded-xs" />
          <h1 className="font-display text-ink-strong m-0 text-[40px] leading-none font-bold tracking-[-0.01em] drop-shadow-[0_4px_30px_rgba(0,0,0,0.5)] sm:text-[56px]">
            Portal DistriLux: pedidos, crédito e carteira no mesmo lugar.
          </h1>
          <p className="text-ink-secondary mt-5 text-[17px] leading-relaxed">
            O portal lê o ERP, mostra o limite disponível antes de cada pedido e
            avisa quando um cliente está deixando de comprar.
          </p>
        </div>

        <ul className="relative z-10 m-0 grid max-w-[540px] list-none gap-4 p-0">
          <li className="flex items-center gap-3.5">
            <span className="border-border-elevated text-brand flex h-9 w-9 flex-none items-center justify-center rounded-full border">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M5 12l5 5 9-10" />
              </svg>
            </span>
            <span className="text-ink text-sm sm:text-base">
              Limite de crédito calculado e visível em cada pedido
            </span>
          </li>
          <li className="flex items-center gap-3.5">
            <span className="border-border-elevated text-brand flex h-9 w-9 flex-none items-center justify-center rounded-full border">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M20 11a8 8 0 0 0-14.5-4.5L4 8" />
                <path d="M4 3v5h5" />
                <path d="M4 13a8 8 0 0 0 14.5 4.5L20 16" />
                <path d="M20 21v-5h-5" />
              </svg>
            </span>
            <span className="text-ink text-sm sm:text-base">
              Dados sincronizados com o ERP pelo menos a cada hora
            </span>
          </li>
          <li className="flex items-center gap-3.5">
            <span className="border-border-elevated text-brand flex h-9 w-9 flex-none items-center justify-center rounded-full border">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h5" />
                <path d="M14 3l5 5v3" />
                <circle cx="16.5" cy="16.5" r="3" />
                <path d="M21 21l-2.3-2.3" />
              </svg>
            </span>
            <span className="text-ink text-sm sm:text-base">
              Documentos dos clientes lidos e triados por um agente
            </span>
          </li>
        </ul>
      </section>

      <section className="flex flex-[1_1_440px] items-center justify-center px-6 py-12">
        <Card
          variant="glass"
          className="ds-fade w-full max-w-[440px] p-9"
          padding="none"
        >
          <p className="text-ink-subtle text-xs font-bold tracking-[0.07em] uppercase">
            Ambiente de referência
          </p>
          <h2 className="text-ink-strong mt-2 text-[28px] font-bold">
            Explorar o portal
          </h2>
          <p className="text-ink-muted mt-2 text-sm leading-relaxed">
            Acesse a ficha do cliente reconstruída ou navegue pelo catálogo
            completo de componentes no padrão dark navy e dourado elétrico da
            DistriLux.
          </p>

          <div className="mt-7 grid gap-3">
            <Link
              className="ds-btn-primary border-brand bg-brand text-ink-inverse hover:border-brand-hover hover:bg-brand-hover inline-flex min-h-[46px] items-center justify-center rounded-md border px-5 text-[15px] font-bold no-underline transition-[background-color,border-color,box-shadow,transform]"
              to="/prototype/customer-profile"
            >
              Ver protótipo da ficha do cliente
            </Link>
            <Link
              className="border-border-strong bg-surface-muted text-ink hover:border-border-hover hover:bg-surface-hover inline-flex min-h-10 items-center justify-center rounded-md border px-4 text-sm font-semibold no-underline transition-colors"
              to="/prototype/design-system"
            >
              Explorar catálogo do design system
            </Link>
          </div>
        </Card>
      </section>
    </main>
  );
}
