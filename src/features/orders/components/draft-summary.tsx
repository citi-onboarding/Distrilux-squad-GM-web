import type { ReactNode } from "react";

import { formatBrl } from "@/shared/lib/format-money";
import { Card } from "@/shared/ui/card";

import type { Draft } from "../api/orders-schemas";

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
      <dl className="grid gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-ink-muted text-[13px] font-semibold">
            Limite disponível
          </dt>
          <dd className="text-ink-strong m-0 font-semibold tabular-nums">
            {formatBrl(credit.availableCents)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-ink-strong text-sm font-bold">Total do pedido</dt>
          <dd className="text-ink-strong m-0 text-lg font-bold tabular-nums">
            {formatBrl(draft.totalCents)}
          </dd>
        </div>
        <div className="border-border flex items-baseline justify-between gap-4 border-t pt-3">
          <dt className="text-ink-muted text-[13px] font-semibold">
            Disponível após o pedido
          </dt>
          <dd
            className={`m-0 font-bold tabular-nums ${passes ? "text-danger" : "text-ink-strong"}`}
          >
            {formatBrl(credit.availableAfterCents)}
          </dd>
        </div>
      </dl>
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
