import type { InvoicingMonth } from "../api/commercial-panel-schemas";
import { shortMonthLabel } from "../lib/panel-month";

export type MonthlyChartProps = {
  months: readonly InvoicingMonth[];
};

const SLOT = 34;
const BAR = 24;
const TOP = 22;
const PLOT = 180;
const BOTTOM = 38;

/**
 * One stacked bar per month: the spreadsheet history under the ERP (DESIGN.md:
 * `accent` and `accent-light`). The numbers are read from the table beside it,
 * so the drawing is one image with a name.
 */
export function MonthlyChart({ months }: MonthlyChartProps) {
  const largest = Math.max(1, ...months.map((month) => month.totalCents));
  const width = Math.max(1, months.length) * SLOT;
  const baseline = TOP + PLOT;
  const height = baseline + BOTTOM;
  const scale = (cents: number) => (cents / largest) * PLOT;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div
        className="overflow-x-auto"
        // A scrollable region must be reachable from the keyboard (WCAG 2.1.1).
        tabIndex={0}
      >
        <svg
          role="img"
          aria-label="Gráfico do faturamento por mês"
          viewBox={`0 0 ${String(width)} ${String(height)}`}
          className="h-auto w-full min-w-[640px]"
        >
          <line
            x1={0}
            x2={width}
            y1={baseline}
            y2={baseline}
            className="stroke-border"
          />
          {months.map((entry, index) => {
            const x = index * SLOT + (SLOT - BAR) / 2;
            const center = index * SLOT + SLOT / 2;
            const historyHeight = scale(entry.historyCents);
            const erpHeight = scale(entry.erpCents);
            const top = baseline - historyHeight - erpHeight;
            // A month at zero still gets a visible outline above the baseline.
            const outlineTop = Math.min(top, baseline - 4) - 2;
            return (
              <g key={entry.month}>
                <rect
                  x={x}
                  y={baseline - historyHeight}
                  width={BAR}
                  height={historyHeight}
                  rx={2}
                  className="fill-accent"
                />
                <rect
                  x={x}
                  y={top}
                  width={BAR}
                  height={erpHeight}
                  rx={2}
                  className="fill-accent-light"
                />
                {entry.partial ? (
                  <>
                    <rect
                      x={x - 2}
                      y={outlineTop}
                      width={BAR + 4}
                      height={baseline - outlineTop}
                      className="stroke-ink-muted fill-none"
                      strokeDasharray="4 3"
                    />
                    <text
                      x={center}
                      y={outlineTop - 6}
                      textAnchor="middle"
                      className="fill-ink-muted text-[10px]"
                    >
                      parcial
                    </text>
                  </>
                ) : null}
                <text
                  x={center}
                  y={baseline + 15}
                  textAnchor="middle"
                  className="fill-ink-muted text-[10px]"
                >
                  {shortMonthLabel(entry.month)}
                </text>
                {entry.month.endsWith("-01") ? (
                  <text
                    x={center}
                    y={baseline + 30}
                    textAnchor="middle"
                    className="fill-ink text-[10px] font-bold"
                  >
                    {entry.month.slice(0, 4)}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>
      <ul
        aria-label="Legenda do gráfico"
        className="text-ink m-0 flex list-none flex-wrap gap-4 p-0 text-sm"
      >
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="bg-accent size-3 rounded-sm" />
          Histórico das planilhas
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="bg-accent-light size-3 rounded-sm"
          />
          ERP
        </li>
      </ul>
    </div>
  );
}
