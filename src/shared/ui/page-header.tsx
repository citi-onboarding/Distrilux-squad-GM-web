import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export type PageHeaderProps = {
  title: string;
  kicker?: string;
  subtitle?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  backLabel?: string;
  backTo?: string;
  onBack?: () => void;
};

function BackArrowIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}

export function PageHeader({
  title,
  kicker,
  subtitle,
  badge,
  actions,
  backLabel,
  backTo,
  onBack,
}: PageHeaderProps) {
  return (
    <header className="mb-6">
      {backLabel && backTo ? (
        <Link
          to={backTo}
          className="text-brand hover:text-brand-light mb-4 inline-flex items-center gap-1.5 text-sm font-semibold no-underline transition-colors"
        >
          <BackArrowIcon />
          <span>{backLabel}</span>
        </Link>
      ) : backLabel && onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="text-brand hover:text-brand-light mb-4 inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-sm font-semibold transition-colors"
        >
          <BackArrowIcon />
          <span>{backLabel}</span>
        </button>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {kicker ? (
            <p className="text-ink-subtle mb-1.5 text-xs font-bold tracking-[0.07em] uppercase">
              {kicker}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-ink-strong m-0 text-[28px] leading-[1.05] font-bold tracking-[-0.01em] sm:text-4xl">
              {title}
            </h1>
            {badge}
          </div>
          {subtitle ? (
            <div className="text-ink-muted mt-2 text-sm">{subtitle}</div>
          ) : null}
        </div>

        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
