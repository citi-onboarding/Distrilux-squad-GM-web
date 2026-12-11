import { useId, useState } from "react";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";

import { useForwardMutation } from "../api/document-triage-queries";
import type {
  ContractProposal,
  DocumentDestination,
} from "../api/document-triage-schemas";
import { FORWARD_FAILED, formatDay } from "../lib/triage-labels";
import { contractCheckPath, TRIAGE_LINK_CLASSES } from "../lib/triage-paths";

function ForwardOutcome({
  forward,
}: {
  forward: ReturnType<typeof useForwardMutation>;
}) {
  if (forward.isSuccess) {
    return (
      <Banner tone="success" role="status">
        {forward.data.status.label}
      </Banner>
    );
  }
  if (forward.isError) {
    return (
      <Banner tone="danger" role="alert">
        {FORWARD_FAILED}
      </Banner>
    );
  }
  return null;
}

export type ContractActionsProps = {
  client: ApiClient;
  documentId: string;
  proposal: ContractProposal;
  isManager: boolean;
};

/** The manager checks the registration (S3-08); a seller forwards it to her. */
export function ContractActions({
  client,
  documentId,
  proposal,
  isManager,
}: ContractActionsProps) {
  const forward = useForwardMutation(client, documentId);
  const notice = proposal.noticeDays.value;
  return (
    <Card padding="md">
      <div className="flex flex-col gap-3 text-sm">
        <p className="text-ink m-0 font-semibold">
          Proposta do agente: cadastrar o contrato{" "}
          {proposal.number.value ?? "sem número"}
        </p>
        <ul className="text-ink-muted m-0 pl-5">
          <li>Início: {formatDay(proposal.startDate.value)}</li>
          <li>Fim: {formatDay(proposal.endDate.value)}</li>
          <li>
            Aviso prévio: {notice === null ? "—" : `${String(notice)} dias`}
          </li>
          <li>Prazo de aviso: {formatDay(proposal.noticeDeadline)}</li>
        </ul>
        {isManager ? (
          <div className="flex flex-col gap-1">
            <Link
              to={contractCheckPath(documentId)}
              className={TRIAGE_LINK_CLASSES}
            >
              Conferir o cadastro
            </Link>
            <p className="text-ink-subtle m-0 text-xs">
              Ao conferir, você revisa cada campo lido do contrato antes de
              salvar.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-ink-muted m-0">
              Quem cadastra contratos é a gerente comercial.
            </p>
            <div>
              <Button
                variant="primary"
                disabled={forward.isPending}
                onClick={() => forward.mutate("GERENTE")}
              >
                Encaminhar para a gerente
              </Button>
            </div>
          </div>
        )}
        <ForwardOutcome forward={forward} />
      </div>
    </Card>
  );
}

const DESTINATION_SUGGESTIONS: Record<DocumentDestination, string> = {
  FINANCEIRO: "Sugestão do agente: encaminhar para o financeiro",
  GERENTE: "Sugestão do agente: encaminhar para a gerente comercial",
};

const DESTINATION_OPTIONS: readonly {
  value: DocumentDestination;
  label: string;
}[] = [
  { value: "FINANCEIRO", label: "Financeiro" },
  { value: "GERENTE", label: "Gerente comercial" },
];

export type OtherDocumentActionsProps = {
  client: ApiClient;
  documentId: string;
  summary: readonly string[];
  suggestedDestination: DocumentDestination | null;
};

/** The summary of another document and who receives it. */
export function OtherDocumentActions({
  client,
  documentId,
  summary,
  suggestedDestination,
}: OtherDocumentActionsProps) {
  const summaryId = useId();
  const groupName = useId();
  const forward = useForwardMutation(client, documentId);
  const [destination, setDestination] = useState<DocumentDestination>(
    suggestedDestination ?? "GERENTE",
  );
  return (
    <Card padding="md">
      <div className="flex flex-col gap-3 text-sm">
        <h2 id={summaryId} className="text-ink m-0 text-base font-semibold">
          Resumo
        </h2>
        <ul aria-labelledby={summaryId} className="text-ink m-0 pl-5">
          {summary.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        {suggestedDestination ? (
          <p className="text-ink-muted m-0">
            {DESTINATION_SUGGESTIONS[suggestedDestination]}
          </p>
        ) : null}
        <fieldset className="m-0 flex flex-wrap gap-4 border-0 p-0">
          <legend className="text-ink mb-1 font-medium">Encaminhar para</legend>
          {DESTINATION_OPTIONS.map((option) => (
            <label key={option.value} className="flex items-center gap-2">
              <input
                type="radio"
                name={groupName}
                checked={destination === option.value}
                onChange={() => setDestination(option.value)}
              />
              {option.label}
            </label>
          ))}
        </fieldset>
        <div>
          <Button
            variant="primary"
            disabled={forward.isPending}
            onClick={() => forward.mutate(destination)}
          >
            Encaminhar
          </Button>
        </div>
        <ForwardOutcome forward={forward} />
      </div>
    </Card>
  );
}
