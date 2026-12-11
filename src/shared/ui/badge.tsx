import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

export type BadgeProps = {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
};

const toneClasses: Record<BadgeTone, string> = {
  neutral:
    "bg-surface-muted text-ink-secondary ring-1 ring-inset ring-ink-muted/25",
  info: "bg-info-subtle text-info ring-1 ring-inset ring-accent-light/30",
  success:
    "bg-success-subtle text-success ring-1 ring-inset ring-success-dot/30",
  warning: "bg-warning-subtle text-warning ring-1 ring-inset ring-brand/35",
  danger: "bg-danger-subtle text-danger ring-1 ring-inset ring-danger-dot/35",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex min-h-6 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${toneClasses[tone]} ${className}`.trim()}
    >
      {/* Visual v2: a lit LED in the tone; the text alone carries the meaning. */}
      <span
        aria-hidden="true"
        data-led="true"
        className="h-1.5 w-1.5 flex-none rounded-full bg-current shadow-[0_0_8px_currentColor]"
      />
      {children}
    </span>
  );
}
