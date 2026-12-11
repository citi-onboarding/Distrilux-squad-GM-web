import { useId } from "react";

import type { TriageStep } from "../api/document-triage-schemas";
import { stepLabel, stepResult } from "../lib/triage-labels";

/** Every step of the read-only agent, in order (US-023). */
export function AgentSteps({ steps }: { steps: readonly TriageStep[] }) {
  const headingId = useId();
  return (
    <section className="flex flex-col gap-2">
      <h2 id={headingId} className="text-ink m-0 text-base font-semibold">
        Passos do agente · {steps.length}
      </h2>
      <ol aria-labelledby={headingId} className="m-0 flex flex-col gap-2 pl-5">
        {steps.map((step) => (
          <li key={step.position} className="text-sm">
            <span className="text-ink font-medium">{stepLabel(step.tool)}</span>
            {": "}
            <span className="text-ink-muted">
              {stepResult(step.resultSummary)}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-ink-subtle m-0 text-xs">
        O agente só consulta: ele não grava, não envia e não aprova nada. Cada
        triagem fica registrada com estes passos.
      </p>
    </section>
  );
}
