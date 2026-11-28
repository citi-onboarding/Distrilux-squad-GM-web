import { useId } from "react";
import type { ReactNode } from "react";

export type CardProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

export function Card({ title, description, children }: CardProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="border-border bg-surface rounded-lg border p-6"
    >
      <div className="mb-4">
        <h2 id={headingId} className="text-ink text-lg font-semibold">
          {title}
        </h2>
        {description ? (
          <p className="text-ink-muted mt-1 text-sm">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
