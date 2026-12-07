import type { ReactNode } from "react";

import { formatBrl } from "@/shared/lib/format-money";
import { Card } from "@/shared/ui/card";

import type { Draft } from "../api/orders-schemas";
import { SummaryFigures } from "./summary-figures";

export function DraftSummary({
  draft,
  actions,
}: {
  draft: Draft;
  actions: ReactNode;
}) {
  const { credit } = draft;
  const passes = credit.exceedsByCents > 0;
  return (
    <Card title="Resumo do pedido" titleStyle="kicker" variant="elevated">
      <SummaryFigures
        figures={[
          {
            label: "Limite disponível",
            value: formatBrl(credit.availableCents),
          },
          {
            label: "Total do pedido",
            value: formatBrl(draft.totalCents),
            strong: true,
          },
          {
            label: "Disponível após o pedido",
            value: formatBrl(credit.availableAfterCents),
            danger: passes,
            separated: true,
          },
        ]}
      />
      {passes ? (
        <p className="text-danger mt-2 text-[13px] font-semibold">
          Passa do limite em {formatBrl(credit.exceedsByCents)}.
        </p>
      ) : null}
      <p className="text-ink-muted mt-3 text-xs">
        Total e limite recalculados a cada mudança.
      </p>
      <div className="mt-4 grid gap-2">{actions}</div>
    </Card>
  );
}
