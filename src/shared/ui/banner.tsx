import type { ReactNode } from "react";

export type BannerTone = "neutral" | "info" | "success" | "warning" | "danger";

export type BannerProps = {
  tone?: BannerTone;
  title?: string;
  action?: ReactNode;
  role?: "alert" | "status";
  className?: string;
  children: ReactNode;
};

const toneClasses: Record<BannerTone, string> = {
  neutral:
    "bg-surface-muted text-ink-secondary ring-1 ring-inset ring-ink-muted/25",
  info: "bg-info-subtle text-info ring-1 ring-inset ring-accent-light/30",
  success:
    "bg-success-subtle text-success ring-1 ring-inset ring-success-dot/30",
  warning: "bg-warning-subtle text-warning ring-1 ring-inset ring-brand/35",
  danger: "bg-danger-subtle text-danger ring-1 ring-inset ring-danger-dot/35",
};

function ToneIcon({ tone }: { tone: BannerTone }) {
  if (tone === "success") {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mt-0.5 flex-none"
        aria-hidden="true"
      >
        <path d="M5 12l5 5 9-10" />
      </svg>
    );
  }

  if (tone === "warning" || tone === "danger") {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mt-0.5 flex-none"
        aria-hidden="true"
      >
        <path d="M12 3l10 18H2z" />
        <path d="M12 10v5M12 18v.01" />
      </svg>
    );
  }

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-0.5 flex-none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8v.01" />
    </svg>
  );
}

export function Banner({
  tone = "info",
  title,
  action,
  role,
  className = "",
  children,
}: BannerProps) {
  const effectiveRole =
    role ?? (tone === "danger" || tone === "warning" ? "alert" : "status");

  return (
    <div
      role={effectiveRole}
      className={`flex items-start gap-3 rounded-lg px-4 py-3.5 text-sm leading-relaxed ${toneClasses[tone]} ${className}`.trim()}
    >
      <ToneIcon tone={tone} />
      <div className="min-w-0 flex-1">
        {title ? <strong className="mr-1.5 font-bold">{title}</strong> : null}
        <span>{children}</span>
      </div>
      {action ? <div className="flex-none self-center">{action}</div> : null}
    </div>
  );
}
