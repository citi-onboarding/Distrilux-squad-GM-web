import { formatBrl } from "@/shared/lib/format-money";
import { Button } from "@/shared/ui/button";
import { CountUpNumber } from "@/shared/ui/count-up-number";
import { KpiCard } from "@/shared/ui/kpi-card";

import type { PanelWeek } from "../api/commercial-panel-schemas";
import { formatShortRange, formatWeekChange } from "../lib/panel-week";

export type WeekSummaryProps = {
  week: PanelWeek;
  onShowOverdue: () => void;
};

// Counting runs over fractions; each frame shows whole cents and customers.
const formatCents = (cents: number) => formatBrl(Math.round(cents));
const formatCount = (count: number) => String(Math.round(count));

export function WeekSummary({ week, onShowOverdue }: WeekSummaryProps) {
  const { currentWeek, previousWeek } = week;
  const fell = currentWeek.invoicedCents < previousWeek.invoicedCents;
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <KpiCard
        featured
        label="Faturamento da semana"
        value={
          <CountUpNumber
            value={currentWeek.invoicedCents}
            format={formatCents}
          />
        }
        supportingText="Títulos emitidos na semana"
      />
      <KpiCard
        label={`Semana anterior (${formatShortRange(previousWeek.from, previousWeek.to)})`}
        value={
          <CountUpNumber
            value={previousWeek.invoicedCents}
            format={formatCents}
          />
        }
        supportingText={formatWeekChange(
          currentWeek.invoicedCents,
          previousWeek.invoicedCents,
        )}
        supportingTone={
          previousWeek.invoicedCents === 0
            ? "muted"
            : fell
              ? "danger"
              : "success"
        }
      />
      <div className="ds-card border-border flex flex-col items-start rounded-xl border px-5 py-4.5">
        <span className="text-ink-muted block text-[13px]">
          Clientes em atraso
        </span>
        <span className="font-display text-ink-strong mt-1.5 block text-4xl leading-none font-bold tabular-nums">
          <CountUpNumber value={week.overdueCustomers} format={formatCount} />
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="mt-1 -ml-3"
          onClick={onShowOverdue}
        >
          Ver lista
        </Button>
      </div>
    </div>
  );
}
