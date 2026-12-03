import { useId } from "react";
import type { ReactNode } from "react";

export type CardVariant = "default" | "elevated" | "warning" | "glass";
export type CardPadding = "none" | "md" | "lg";
export type CardTitleStyle = "heading" | "kicker";

export type CardProps = {
  title?: string;
  titleStyle?: CardTitleStyle;
  description?: string;
  variant?: CardVariant;
  padding?: CardPadding;
  className?: string;
  children: ReactNode;
};

const variantClasses: Record<CardVariant, string> = {
  default: "ds-card border border-border",
  elevated: "ds-card border-2 border-border-elevated",
  warning: "bg-warning-surface border border-warning-border",
  glass: "ds-glass border border-border-elevated",
};

const paddingClasses: Record<CardPadding, string> = {
  none: "",
  md: "p-5",
  lg: "p-6",
};

export function Card({
  title,
  titleStyle = "heading",
  description,
  variant = "default",
  padding = "lg",
  className = "",
  children,
}: CardProps) {
  const headingId = useId();
  const baseClassName =
    `rounded-xl ${variantClasses[variant]} ${paddingClasses[padding]} ${className}`.trim();

  if (!title) {
    return <div className={baseClassName}>{children}</div>;
  }

  return (
    <section aria-labelledby={headingId} className={baseClassName}>
      <div className={padding === "none" ? "px-5 pt-5 pb-3" : "mb-4"}>
        <h2
          id={headingId}
          className={
            titleStyle === "kicker"
              ? "text-ink-subtle text-xs font-bold tracking-[0.07em] uppercase"
              : "text-ink-strong text-lg font-bold"
          }
        >
          {title}
        </h2>
        {description ? (
          <p className="text-ink-muted mt-1 text-[13px]">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
