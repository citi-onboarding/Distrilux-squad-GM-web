import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { usePauseWhenHidden } from "@/shared/lib/motion/use-pause-when-hidden";
import { Button } from "@/shared/ui/button";

const BREAKERS = [
  { name: "Lendo o PDF", rating: "16A" },
  { name: "Classificando", rating: "20A" },
  { name: "Procurando o cliente", rating: "25A" },
  { name: "Casando os produtos", rating: "32A" },
] as const;

const CALM_AFTER_SECONDS = 30;

export type TriageBoardProps = {
  state: "working" | "tripped";
  fileName: string;
  /** The API's sentence when the board tripped. */
  failure: string | null;
  onRetry: () => void;
  /** Back to the drop area, for a file the API refused. */
  onChooseAnother: () => void;
  manualOrderPath: string;
};

function clock(seconds: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

/**
 * The triage as a breaker board (show-triage-breaker-board). The API answers
 * once, so every breaker works until then and all trip on a failure: the
 * board never shows progress it does not have.
 */
export function TriageBoard({
  state,
  fileName,
  failure,
  onRetry,
  onChooseAnother,
  manualOrderPath,
}: TriageBoardProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const retryRef = useRef<HTMLButtonElement | null>(null);
  const [seconds, setSeconds] = useState(0);
  const tripped = state === "tripped";
  usePauseWhenHidden(rootRef);

  useEffect(() => {
    if (tripped) return;
    const startedAt = Date.now();
    const tick = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(tick);
  }, [tripped]);

  useEffect(() => {
    if (tripped) retryRef.current?.focus();
  }, [tripped]);

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Quadro de triagem"
      data-triage-board={state}
      className="grid items-start gap-4 lg:grid-cols-[minmax(200px,280px)_1fr]"
    >
      <div className="ds-triage-doc border-border bg-surface rounded-lg border p-4">
        <div aria-hidden="true" className="ds-triage-paper max-lg:hidden">
          <i className="h" />
          <i className="s" />
          <i />
          <i className="m" />
          <i />
          <i className="s" />
          <i className="m" />
        </div>
        <p className="text-ink-strong m-0 text-sm font-bold break-all lg:mt-3">
          {fileName}
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <div
          className={`ds-triage-box ${tripped ? "ds-triage-box-fault" : ""}`}
        >
          <div className="mb-4 flex items-center justify-between gap-3 px-1">
            <span className="ds-triage-plate">
              {tripped ? "Disjuntor desarmou" : "Quadro de triagem"}
            </span>
            <span
              aria-hidden="true"
              className="font-display text-ink text-xl font-semibold tabular-nums"
            >
              {clock(seconds)}
            </span>
          </div>
          <div aria-hidden="true" className="ds-triage-busbar">
            <i />
          </div>
          <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-4">
            {BREAKERS.map((breaker) => (
              <li
                key={breaker.name}
                className={`ds-breaker ${tripped ? "ds-breaker-trip" : "ds-breaker-work"}`}
              >
                <span aria-hidden="true" className="ds-breaker-rating">
                  {breaker.rating}
                </span>
                <span aria-hidden="true" className="ds-breaker-slot">
                  <span className="ds-breaker-lever" />
                </span>
                <span data-breaker className="ds-breaker-name">
                  {breaker.name}
                  <span className="sr-only">: </span>
                  <span className="ds-breaker-state">
                    {tripped ? "desarmou" : "em andamento"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div
          role="status"
          className="border-border bg-surface rounded-lg border p-4"
        >
          {tripped ? (
            <>
              <h2 className="text-ink-strong m-0 text-lg font-bold">
                Não foi possível ler o documento
              </h2>
              <p className="text-ink-muted m-0 mt-1.5">{failure}</p>
            </>
          ) : (
            <>
              <p className="text-ink-strong m-0 font-semibold">
                O agente está lendo o documento e consultando o portal…
              </p>
              <p className="text-ink-muted m-0 mt-1.5 text-sm">
                Isso costuma levar menos de um minuto. Você pode continuar aqui.
              </p>
              {seconds >= CALM_AFTER_SECONDS ? (
                <p className="ds-fade text-ink m-0 mt-3 text-sm">
                  Documentos com muitas páginas demoram um pouco mais. Pode
                  esperar com calma: nada é gravado nem enviado sem você
                  conferir.
                </p>
              ) : null}
            </>
          )}
        </div>
        {tripped ? (
          <div className="flex flex-wrap gap-2.5">
            <Button ref={retryRef} variant="primary" onClick={onRetry}>
              Tentar de novo
            </Button>
            <Button onClick={onChooseAnother}>Escolher outro arquivo</Button>
            <Link
              to={manualOrderPath}
              className="border-border-elevated text-ink-strong hover:bg-surface-hover inline-flex min-h-10 items-center rounded-md border px-4 text-sm font-bold no-underline"
            >
              Montar o pedido à mão
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
