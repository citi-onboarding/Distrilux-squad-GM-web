import { formatCalendarDay } from "@/shared/lib/datetime";
import { formatBrl } from "@/shared/lib/format-money";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";

import type { CustomerRisk } from "../api/customer-risk-schemas";
import { formatRecifeDay, riskBandLabel } from "../lib/risk-labels";

const BAND_TONES = {
  ALTO: "danger",
  MEDIO: "warning",
  BAIXO: "success",
} as const;

export type RiskCardProps = {
  data: CustomerRisk | undefined;
  failed: boolean;
};

export function RiskCard({ data, failed }: RiskCardProps) {
  let content;
  if (failed) {
    content = (
      <p className="text-danger m-0 text-sm">
        Não foi possível carregar o risco.
      </p>
    );
  } else if (data === undefined) {
    content = <p className="text-ink-muted m-0 text-sm">Carregando...</p>;
  } else if (data.risk === null) {
    content = (
      <p className="text-ink-muted m-0 text-sm">
        Sem risco calculado para este cliente.
      </p>
    );
  } else {
    const { risk } = data;
    content = (
      <div className="flex flex-col items-start gap-2 text-sm">
        <Badge tone={BAND_TONES[risk.band]}>{riskBandLabel(risk.band)}</Badge>
        <p className="text-ink m-0">{risk.reason}</p>
        <p className="text-ink-muted m-0">
          {`Última compra ${formatCalendarDay(risk.lastPurchaseOn)}`}
        </p>
        <p className="text-ink-muted m-0">
          <span>Faturamento 12 meses</span>{" "}
          <span className="text-ink-strong font-semibold tabular-nums">
            {formatBrl(risk.revenue12mCents)}
          </span>
        </p>
        {data.calculatedAt === null ? null : (
          <p className="text-ink-subtle m-0 text-[13px]">
            {`Calculado em ${formatRecifeDay(data.calculatedAt)}`}
          </p>
        )}
      </div>
    );
  }

  return (
    <Card title="Risco de perda" titleStyle="kicker">
      {content}
    </Card>
  );
}
