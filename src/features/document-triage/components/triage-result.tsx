import type { ReactNode } from "react";

import { Badge } from "@/shared/ui/badge";
import { Banner } from "@/shared/ui/banner";
import { Card } from "@/shared/ui/card";

import type { Triage } from "../api/document-triage-schemas";
import { kindLabel } from "../lib/triage-labels";
import { AgentSteps } from "./agent-steps";
import { CustomerFound } from "./customer-choice";
import { DiscardedNote } from "./discard-document";

/** A draft or a registered contract stays; a discarded one is done. */
const DISCARDABLE = new Set<Triage["status"]["kind"]>([
  "waiting",
  "illegible",
  "forwarded",
]);

export type TriageResultProps = {
  triage: Triage;
  /** The PDF panel, shown next to the result. */
  pdf: ReactNode;
  /** Links of the illegible file, filled by the page. */
  illegibleActions: ReactNode;
  /**
   * What the person does with this kind, filled by the page: the draft of an
   * order (with its customer choice), or the contract and other actions.
   */
  kindPanel: ReactNode;
  /** "Descartar documento", filled by the page; shown only when allowed. */
  discardAction: ReactNode;
};

function Alerts({ alerts }: { alerts: readonly string[] }) {
  if (alerts.length === 0) return null;
  return (
    <Banner
      tone="warning"
      title="O documento tem texto pedindo ações ao sistema."
    >
      <p className="m-0">
        O portal não segue instruções de documentos: nada foi aprovado e nenhum
        desconto foi aplicado. O texto aparece só para você ler.
      </p>
      <ul className="m-0 mt-2 pl-5">
        {alerts.map((alert) => (
          <li key={alert}>{alert}</li>
        ))}
      </ul>
    </Banner>
  );
}

function CustomerCard({ triage }: { triage: Triage }) {
  const customer = triage.customer.match;
  // The API never matches a customer to an illegible file.
  if (!customer) return null;
  return (
    <Card title="Cliente" padding="md">
      <CustomerFound customer={customer} />
    </Card>
  );
}

function Illegible({ actions }: { actions: ReactNode }) {
  return (
    <Card padding="md">
      <div className="flex flex-col gap-2">
        <p className="text-ink m-0 font-semibold">
          Não foi possível ler este arquivo.
        </p>
        <p className="text-ink-muted m-0 text-sm">
          O documento ficou registrado como não lido. Confira se é o arquivo
          certo ou peça outro ao cliente.
        </p>
        <div className="flex flex-wrap gap-4">{actions}</div>
      </div>
    </Card>
  );
}

/** The result next to the PDF: stacked below 1024 px. */
export function TriageResult({
  triage,
  pdf,
  illegibleActions,
  kindPanel,
  discardAction,
}: TriageResultProps) {
  const discarded = triage.status.kind === "discarded";
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
      <section aria-label="Documento enviado" className="min-w-0">
        {pdf}
      </section>
      <section aria-label="Resultado" className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-ink m-0">
            <span className="text-ink-muted">O agente classificou como</span>{" "}
            <strong>{kindLabel(triage.kind)}</strong>
          </p>
          <p className="text-ink-muted m-0 text-sm">{triage.reason}</p>
          <div>
            <Badge tone="info">{triage.status.label}</Badge>
          </div>
          {DISCARDABLE.has(triage.status.kind) ? discardAction : null}
        </div>
        <Alerts alerts={triage.alerts} />
        {discarded ? <DiscardedNote status={triage.status} /> : null}
        {triage.kind === "illegible" && !discarded ? (
          <Illegible actions={illegibleActions} />
        ) : null}
        {triage.kind === "order" ? null : <CustomerCard triage={triage} />}
        {discarded ? null : kindPanel}
        <AgentSteps steps={triage.steps} />
      </section>
    </div>
  );
}
