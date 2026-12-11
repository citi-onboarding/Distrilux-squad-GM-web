import { useLatestHistoricalLoadQuery } from "@/features/historical-load/api/historical-load-queries";
import { LoadFileSection } from "@/features/historical-load/components/load-file-section";
import { recifeDayAndTime } from "@/shared/lib/datetime";
import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";

import { useApiClient } from "../api-client";

const TITLE = "Carga do histórico";

function startedLabel(startedAt: string): string {
  const { day, time } = recifeDayAndTime(startedAt);
  return `Última carga em ${day} às ${time}`;
}

// The administrator's report of the historical load (S3-16, US-012). It shows
// no ERP data, so it has no outdated-data warning.
export function HistoricalLoadPage() {
  const apiClient = useApiClient();
  const query = useLatestHistoricalLoadQuery(apiClient);

  if (query.isError) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <PageHeader title={TITLE} />
        <EmptyState
          description="Não foi possível carregar a carga do histórico."
          action={
            <Button variant="primary" onClick={() => void query.refetch()}>
              Tentar novamente
            </Button>
          }
        />
      </div>
    );
  }

  if (query.data === undefined) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <PageHeader title={TITLE} />
        <LoadingState message="Carregando a carga do histórico..." />
      </div>
    );
  }

  const { run } = query.data;
  if (run === null) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <PageHeader title={TITLE} />
        <EmptyState description="A carga do histórico ainda não rodou." />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <PageHeader title={TITLE} subtitle={startedLabel(run.startedAt)} />
      {run.result === "failed" ? (
        <Banner tone="warning" role="status">
          A última carga falhou. Os números podem estar incompletos.
        </Banner>
      ) : null}
      {run.files.map((file) => (
        <LoadFileSection key={file.file} file={file} />
      ))}
    </div>
  );
}
