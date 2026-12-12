import { useState } from "react";
import { useNavigate } from "react-router-dom";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import {
  useTriageListQuery,
  useUploadDocumentMutation,
} from "@/features/document-triage/api/document-triage-queries";
import { TriageBoard } from "@/features/document-triage/components/triage-board";
import { TriageList } from "@/features/document-triage/components/triage-list";
import { UploadArea } from "@/features/document-triage/components/upload-area";
import { triageResultPath } from "@/features/document-triage/lib/triage-paths";
import { uploadFailure } from "@/features/document-triage/lib/triage-upload";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";

import { useApiClient } from "../api-client";

export function DocumentTriagePage({ user }: { user: AuthenticatedUser }) {
  const apiClient = useApiClient();
  const navigate = useNavigate();
  const upload = useUploadDocumentMutation(apiClient);
  const listQuery = useTriageListQuery(apiClient);
  // The last file sent, so a tripped board can send it again.
  const [file, setFile] = useState<File | null>(null);
  // Each send starts a fresh board, with its timer back at 00:00.
  const [attempt, setAttempt] = useState(0);

  function send(next: File) {
    setFile(next);
    setAttempt((value) => value + 1);
    upload.mutate(next, {
      onSuccess: (triage) => {
        void navigate(triageResultPath(triage.id));
      },
    });
  }

  let list;
  if (listQuery.isError) {
    list = (
      <EmptyState
        description="Não foi possível carregar as triagens."
        action={
          <Button variant="primary" onClick={() => void listQuery.refetch()}>
            Tentar novamente
          </Button>
        }
      />
    );
  } else if (listQuery.data === undefined) {
    list = <LoadingState message="Carregando triagens..." />;
  } else {
    list = (
      <TriageList rows={listQuery.data} showSender={user.papel === "GERENTE"} />
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="Triagem de documentos"
        subtitle="Envie qualquer documento que um cliente mandou. O agente diz se é pedido, contrato ou outro documento, e de qual cliente, consulta o portal e propõe o que fazer. Nada é gravado nem enviado sem a sua confirmação."
      />
      {file && (upload.isPending || upload.isError) ? (
        <TriageBoard
          key={attempt}
          state={upload.isError ? "tripped" : "working"}
          fileName={file.name}
          failure={upload.isError ? uploadFailure(upload.error) : null}
          onRetry={() => send(file)}
          onChooseAnother={() => upload.reset()}
          manualOrderPath="/pedidos/novo"
        />
      ) : (
        <UploadArea onSend={send} />
      )}
      {list}
    </div>
  );
}
