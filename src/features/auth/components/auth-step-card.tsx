import { useEffect, useRef, type ReactNode } from "react";

import { Card } from "@/shared/ui/card";

export type AuthStepCardProps = {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
};

/**
 * The card of a second-factor step. Its heading takes the focus when the step
 * appears, so a screen reader announces the new step.
 */
export function AuthStepCard({
  eyebrow,
  title,
  description,
  children,
}: AuthStepCardProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <Card
      variant="glass"
      className="ds-fade w-full max-w-[440px] p-6 sm:p-9"
      padding="none"
    >
      <p className="text-ink-subtle text-xs font-bold tracking-[0.07em] uppercase">
        {eyebrow}
      </p>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-ink-strong mt-2 text-[28px] font-bold outline-none"
      >
        {title}
      </h2>
      {description ? (
        <div className="text-ink-muted mt-2 text-sm leading-relaxed">
          {description}
        </div>
      ) : null}
      {children}
    </Card>
  );
}
