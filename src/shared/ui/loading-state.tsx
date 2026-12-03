import { Spinner } from "./spinner";

export type LoadingStateVariant = "page" | "section" | "inline";

export type LoadingStateProps = {
  message?: string;
  variant?: LoadingStateVariant;
  rows?: number;
  className?: string;
};

export function LoadingState({
  message = "Carregando...",
  variant = "section",
  rows = 3,
  className = "",
}: LoadingStateProps) {
  if (variant === "page") {
    return (
      <main
        className={`ds-canvas flex min-h-screen items-center justify-center px-4 ${className}`.trim()}
      >
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="ds-card border-border text-ink-secondary flex items-center gap-3 rounded-xl border px-6 py-4 text-sm font-medium"
        >
          <Spinner size="sm" />
          <span>{message}</span>
        </div>
      </main>
    );
  }

  if (variant === "inline") {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className={`text-ink-muted inline-flex items-center gap-2.5 text-sm font-medium ${className}`.trim()}
      >
        <Spinner size="sm" />
        <span>{message}</span>
      </div>
    );
  }

  const skeletonCount = Math.max(0, Math.min(8, rows));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`ds-card border-border rounded-xl border p-6 ${className}`.trim()}
    >
      <div className="text-ink-secondary flex items-center gap-3 text-sm font-medium">
        <Spinner size="sm" />
        <span>{message}</span>
      </div>
      {skeletonCount > 0 ? (
        <div aria-hidden="true" className="mt-4 grid gap-2.5">
          {Array.from({ length: skeletonCount }, (_, index) => (
            <div
              key={index}
              className={`ds-skeleton h-9 rounded-md ${
                index === skeletonCount - 1 ? "w-4/5" : "w-full"
              }`}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
