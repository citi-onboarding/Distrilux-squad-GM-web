export type ProgressBarTone =
  "accent" | "brand" | "success" | "warning" | "danger";

export type ProgressBarProps = {
  value: number;
  max?: number;
  label: string;
  tone?: ProgressBarTone;
  size?: "sm" | "md";
  className?: string;
};

const toneClasses: Record<ProgressBarTone, string> = {
  accent: "bg-accent",
  brand: "bg-brand",
  success: "bg-success-dot",
  warning: "bg-warning-dot",
  danger: "bg-danger-dot",
};

const sizeClasses: Record<"sm" | "md", string> = {
  sm: "h-2",
  md: "h-2.5",
};

export function ProgressBar({
  value,
  max = 100,
  label,
  tone = "accent",
  size = "sm",
  className = "",
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clampedValue = Math.min(safeMax, Math.max(0, value));
  const percentage = Math.round((clampedValue / safeMax) * 100);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clampedValue}
      className={`bg-surface-track w-full overflow-hidden rounded-full ${sizeClasses[size]} ${className}`.trim()}
    >
      <div
        className={`ds-bar-grow h-full w-full origin-left rounded-full shadow-[0_0_12px_rgba(242,183,5,0.25)] transition-transform duration-500 ease-out ${toneClasses[tone]}`}
        style={{ transform: `scaleX(${String(percentage / 100)})` }}
      />
    </div>
  );
}
