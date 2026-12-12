import type { ReactNode } from "react";

export type KpiSupportingTone =
  "muted" | "brand" | "info" | "success" | "danger";

export type KpiCardProps = {
  label: string;
  value: ReactNode;
  supportingText?: string;
  supportingTone?: KpiSupportingTone;
  featured?: boolean;
  onClick?: () => void;
  className?: string;
};

const supportingToneClasses: Record<KpiSupportingTone, string> = {
  muted: "text-ink-muted",
  brand: "text-brand",
  info: "text-info font-semibold",
  success: "text-success font-semibold",
  danger: "text-danger font-semibold",
};

export function KpiCard({
  label,
  value,
  supportingText,
  supportingTone,
  featured = false,
  onClick,
  className = "",
}: KpiCardProps) {
  const resolvedSupportingTone =
    supportingTone ?? (featured ? "brand" : "muted");

  const surfaceClass = featured
    ? "ds-kpi ds-kpi-featured border"
    : "ds-card ds-kpi border border-border";

  const content = (
    <>
      <span
        className={`font-display block text-[11.5px] font-semibold tracking-[0.14em] uppercase ${featured ? "text-ink-secondary" : "text-ink-muted"}`}
      >
        {label}
      </span>
      <span
        className={`font-display mt-1.5 block text-4xl leading-none font-bold tracking-[-0.01em] tabular-nums ${
          featured ? "text-brand ds-kpi-featured-value" : "text-ink-strong"
        }`}
      >
        {value}
      </span>
      {supportingText ? (
        <span
          className={`mt-1.5 block text-[13px] ${supportingToneClasses[resolvedSupportingTone]}`}
        >
          {supportingText}
        </span>
      ) : null}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`ds-card-interactive w-full cursor-pointer rounded-xl px-5 py-4.5 text-left ${surfaceClass} ${className}`.trim()}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={`rounded-xl px-5 py-4.5 ${surfaceClass} ${className}`.trim()}
    >
      {content}
    </div>
  );
}
