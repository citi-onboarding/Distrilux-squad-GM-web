import { useState } from "react";
import { Link } from "react-router-dom";

import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Dialog } from "@/shared/ui/dialog";

import { useDiscardMutation } from "../api/document-triage-queries";
import {
  problemSchema,
  type TriageStatus,
} from "../api/document-triage-schemas";
import { DISCARD_FAILED, discardedNote } from "../lib/triage-labels";
import { TRIAGE_HOME_PATH, TRIAGE_LINK_CLASSES } from "../lib/triage-paths";

/** A refusal (`409`) shows the API's sentence; anything else a retry. */
function refusalOf(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    const problem = problemSchema.safeParse(error.body);
    if (problem.success) return problem.data.detail;
  }
  return DISCARD_FAILED;
}

export type DiscardDocumentProps = {
  client: ApiClient;
  documentId: string;
};

/** "Descartar documento", only after the person confirms it (S3-18). */
export function DiscardDocument({ client, documentId }: DiscardDocumentProps) {
  const discard = useDiscardMutation(client, documentId);
  const [open, setOpen] = useState(false);

  function close() {
    setOpen(false);
    discard.reset();
  }

  return (
    <>
      <div>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Descartar documento
        </Button>
      </div>
      <Dialog
        open={open}
        onClose={close}
        title="Descartar este documento?"
        description="O documento sai da lista de triagens e nenhuma ação fica disponível. Quem descartou e quando ficam registrados."
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              disabled={discard.isPending}
              onClick={() =>
                discard.mutate(undefined, { onSuccess: () => setOpen(false) })
              }
            >
              Descartar
            </Button>
          </>
        }
      >
        {discard.isError ? (
          <Banner tone="danger" role="alert">
            {refusalOf(discard.error)}
          </Banner>
        ) : null}
      </Dialog>
    </>
  );
}

/** Who discarded the document and when; no action is left. */
export function DiscardedNote({ status }: { status: TriageStatus }) {
  return (
    <Card padding="md">
      <div className="flex flex-col gap-2 text-sm">
        <p className="text-ink m-0">
          {status.discardedAt
            ? discardedNote(status.discardedAt, status.discardedBy ?? null)
            : status.label}
        </p>
        <div>
          <Link to={TRIAGE_HOME_PATH} className={TRIAGE_LINK_CLASSES}>
            Voltar para a triagem
          </Link>
        </div>
      </div>
    </Card>
  );
}
