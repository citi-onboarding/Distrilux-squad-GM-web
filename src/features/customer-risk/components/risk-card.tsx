import { formatCalendarDay } from "@/shared/lib/datetime";
import { formatBrl } from "@/shared/lib/format-money";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { DescriptionList } from "@/shared/ui/description-list";

import type { CustomerRisk, RiskFactors } from "../api/customer-risk-schemas";
import {
  formatDaysWithoutBuying,
  formatPurchaseInterval,
  formatRecifeDay,
  formatRevenueDrop,
  formatScore,
  riskBandLabel,
} from "../lib/risk-labels";

const BAND_TONES = {
  ALTO: "danger",
  MEDIO: "warning",
  BAIXO: "success",
} as const;

/** The numbers behind the score (S3-21), as the API answers them. */
function RiskNumbers({
  score,
  factors,
}: {
  score: number;
  factors: RiskFactors;
}) {
  return (
    <DescriptionList
      columns={2}
      items={[
        { label: "Pontuação", value: formatScore(score), numeric: true },
        {
          label: "Dias sem comprar",
          value: formatDaysWithoutBuying(factors.daysWithoutBuying),
        },
        {
          label: "Intervalo médio de compra",
          value: formatPurchaseInterval(factors.averageIntervalDays),
        },
        {
          label: "Compras em 12 meses",
          value: String(factors.purchases12m),
        },
        {
          label: "Queda dos últimos 3 meses",
          value: (
            <span className="flex flex-col gap-0.5">
              <span>{formatRevenueDrop(factors.revenueDrop)}</span>
              <span className="text-ink-muted text-[13px] font-normal">
                {`${formatBrl(factors.revenueLast3mCents)} contra ${formatBrl(
                  factors.revenuePrevious3mCents,
                )} nos 3 meses anteriores`}
              </span>
            </span>
          ),
        },
      ]}
    />
  );
}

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
        {risk.factors ? (
          <div className="w-full py-1">
            <RiskNumbers score={risk.score} factors={risk.factors} />
          </div>
        ) : null}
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
