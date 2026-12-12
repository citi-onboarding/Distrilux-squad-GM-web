import { useEffect, useRef, type ReactNode } from "react";

export type AuthStepCardProps = {
  title: string;
  description?: ReactNode;
  children: ReactNode;
};

/**
 * The content of a sign-in step inside the scene's card (visual v2: no
 * eyebrow). Its heading takes the focus when the step appears, so a screen
 * reader announces the new step.
 */
export function AuthStepCard({
  title,
  description,
  children,
}: AuthStepCardProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="ds-fade">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-ink-strong text-center text-[26px] leading-tight font-bold outline-none"
      >
        {title}
      </h2>
      {description ? (
        <div className="text-ink-muted mt-2 text-sm leading-relaxed">
          {description}
        </div>
      ) : null}
      {children}
    </div>
  );
}
