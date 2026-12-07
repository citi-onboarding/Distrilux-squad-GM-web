export type SummaryFigure = {
  label: string;
  value: string;
  /** The order total: larger and bold. */
  strong?: boolean;
  /** Above the credit: in red. */
  danger?: boolean;
  /** A line above it, to set it apart from the figures before. */
  separated?: boolean;
};

/** The figures of an order summary, as label and value pairs. */
export function SummaryFigures({ figures }: { figures: SummaryFigure[] }) {
  return (
    <dl className="grid gap-3">
      {figures.map((figure) => (
        <div
          key={figure.label}
          className={`flex items-baseline justify-between gap-4 ${figure.separated ? "border-border border-t pt-3" : ""}`.trim()}
        >
          <dt
            className={
              figure.strong
                ? "text-ink-strong text-sm font-bold"
                : "text-ink-muted text-[13px] font-semibold"
            }
          >
            {figure.label}
          </dt>
          <dd
            className={`m-0 font-bold tabular-nums ${figure.danger ? "text-danger" : "text-ink-strong"} ${figure.strong ? "text-lg" : ""}`.trim()}
          >
            {figure.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
