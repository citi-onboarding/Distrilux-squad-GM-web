import type { ReactNode } from "react";

export type EmptyStateVariant = "card" | "inline";

export type EmptyStateProps = {
  title?: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  variant?: EmptyStateVariant;
  className?: string;
};

export function EmptyState({
  title,
  description,
  icon,
  action,
  variant = "card",
  className = "",
}: EmptyStateProps) {
  const isCard = variant === "card";

  return (
    <div
      className={
        isCard
          ? `ds-card border-border rounded-xl border px-6 py-12 text-center ${className}`.trim()
          : `border-border bg-surface-elevated rounded-md border border-dashed px-6 py-8 text-center ${className}`.trim()
      }
    >
      {icon ? (
        <div
          aria-hidden="true"
          className="bg-surface-muted text-ink-muted mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full"
        >
          {icon}
        </div>
      ) : null}

      {title ? (
        <p
          className={
            isCard
              ? "text-ink-strong text-lg font-bold"
              : "text-ink-strong text-sm font-bold"
          }
        >
          {title}
        </p>
      ) : null}

      <p
        className={`text-ink-muted mx-auto max-w-md text-sm leading-relaxed ${
          title ? "mt-1.5" : ""
        }`.trim()}
      >
        {description}
      </p>

      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
