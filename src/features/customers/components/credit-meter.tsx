const TONE_CLASSES = {
  ok: "bg-accent",
  hot: "bg-warning-dot",
  critical: "bg-danger-dot",
} as const;

export type CreditMeterProps = {
  limitCents: number;
  openCents: number;
  overdueCents: number;
};

/** Share of the credit limit in use: blue, amber from 80%, red from 100%. */
export function CreditMeter({
  limitCents,
  openCents,
  overdueCents,
}: CreditMeterProps) {
  const noLimit = limitCents <= 0;
  const used = noLimit
    ? 100
    : Math.round(((openCents + overdueCents) / limitCents) * 100);
  const tone = used >= 100 ? "critical" : used >= 80 ? "hot" : "ok";
  const text = noLimit ? "Sem limite" : `${String(used)}% usado`;

  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="meter"
        aria-label="Limite usado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(used, 100)}
        aria-valuetext={text}
        data-tone={tone}
        className="bg-surface-track h-2 w-full overflow-hidden rounded-full"
      >
        <div
          className={`ds-meter-fill h-full w-full origin-left rounded-full ${TONE_CLASSES[tone]}`}
          style={{ transform: `scaleX(${String(Math.min(used, 100) / 100)})` }}
        />
      </div>
      <span className="text-ink-muted text-xs font-semibold tabular-nums">
        {text}
      </span>
    </div>
  );
}
