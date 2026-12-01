export type SegmentedOption = {
  value: string;
  label: string;
};

export type SegmentedControlProps = {
  options: readonly SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  className?: string;
};

export function SegmentedControl({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
}: SegmentedControlProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`border-border bg-surface-elevated inline-flex flex-wrap gap-0.5 rounded-[9px] border p-[3px] ${className}`.trim()}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={`min-h-7 cursor-pointer rounded-sm border-0 px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              isActive
                ? "bg-brand text-ink-inverse ds-seg-active font-bold"
                : "text-ink-secondary hover:text-ink-strong bg-transparent"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
