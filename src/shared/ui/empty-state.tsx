import type { ReactNode } from "react";

import { BoltIcon } from "./bolt-icon";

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
      <div
        aria-hidden="true"
        className={`mx-auto flex items-center justify-center rounded-full ${
          icon
            ? "bg-surface-muted text-ink-muted mb-4 h-12 w-12"
            : `ds-empty-bolt text-brand ${isCard ? "mb-4 h-12 w-12" : "mb-2 h-8 w-8"}`
        }`}
      >
        {icon ?? <BoltIcon size={isCard ? 24 : 18} />}
      </div>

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
