import { useRef } from "react";
import { Link } from "react-router-dom";

import { usePauseWhenHidden } from "@/shared/lib/motion/use-pause-when-hidden";
import { BrandMark } from "@/shared/ui/brand-mark";
import { PowerGridScene } from "@/shared/ui/power-grid-scene";

const AREAS = [
  {
    title: "Triagem de documentos",
    text: "Envie o PDF do cliente e receba o rascunho do pedido para conferir.",
  },
  {
    title: "Clientes e crédito",
    text: "Limite, títulos em atraso e pedidos de cada cliente da carteira.",
  },
  {
    title: "Sincronização com o ERP",
    text: "Clientes, produtos e títulos atualizados a partir do ERP.",
  },
  {
    title: "Painel do comercial",
    text: "Faturamento da semana, vendedores e clientes em atraso.",
  },
] as const;

const ENTER_CLASSES =
  "ds-btn-primary text-ink-inverse inline-flex min-h-12 items-center justify-center rounded-md px-6 text-[15px] font-bold no-underline";

/**
 * The page a signed-out visitor sees at `/` (add-portal-landing-page): what
 * the portal is for, in the visual v2 identity, and the way to sign in.
 */
export function LandingPage() {
  const sceneRef = useRef<HTMLElement | null>(null);
  usePauseWhenHidden(sceneRef);

  return (
    <main
      ref={sceneRef}
      className="bg-background-deep relative isolate min-h-screen overflow-hidden"
    >
      <PowerGridScene />
      <div className="relative mx-auto flex min-h-screen max-w-[1120px] flex-col px-4 py-6 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <BrandMark />
          <Link
            to="/entrar"
            className="text-ink-secondary hover:text-ink-strong rounded-md px-3 py-2 text-sm font-semibold no-underline"
          >
            Entrar no portal
          </Link>
        </header>

        <section className="ds-fade flex flex-1 flex-col items-center justify-center py-16 text-center">
          <p className="font-display text-ink-muted flex items-center gap-2 text-[11.5px] font-semibold tracking-[0.16em] uppercase">
            <span aria-hidden="true" className="bg-brand h-0.5 w-4 rounded" />
            Portal DistriLux
          </p>
          <h1 className="font-display text-ink-strong mt-3 max-w-[760px] text-4xl leading-[1.05] font-bold sm:text-6xl">
            Pedidos, crédito e carteira no mesmo lugar.
          </h1>
          <p className="text-ink-secondary mt-4 max-w-[560px] text-base sm:text-lg">
            O portal da distribuidora de materiais elétricos para vendedores,
            gerência e financeiro.
          </p>
          <Link to="/entrar" className={`${ENTER_CLASSES} mt-8`}>
            Entrar no portal
          </Link>
        </section>

        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {AREAS.map((area) => (
            <li
              key={area.title}
              className="ds-card border-border rounded-xl border p-5 text-left"
            >
              <h2 className="font-display text-ink-strong m-0 text-lg font-bold">
                {area.title}
              </h2>
              <p className="text-ink-muted mt-2 mb-0 text-sm leading-relaxed">
                {area.text}
              </p>
            </li>
          ))}
        </ul>

        <footer className="text-ink-muted mt-10 text-center text-xs">
          DistriLux · Distribuidora de materiais elétricos
        </footer>
      </div>
    </main>
  );
}
