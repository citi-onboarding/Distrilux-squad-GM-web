import type { AppEnvironment } from "@/shared/lib/env/schema";

export type EnvironmentStripProps = {
  environment: AppEnvironment;
};

/** Tells visitors of the published test environment that its data is not real. */
export function EnvironmentStrip({ environment }: EnvironmentStripProps) {
  if (environment !== "test") {
    return null;
  }

  return (
    <p
      role="note"
      className="bg-warning-subtle text-warning px-4 py-1.5 text-center text-sm font-semibold"
    >
      Ambiente de teste · os dados são de avaliação e podem ser apagados.
    </p>
  );
}
