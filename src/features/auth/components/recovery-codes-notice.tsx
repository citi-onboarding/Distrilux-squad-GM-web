import { useState } from "react";

import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";

import { AuthStepCard } from "./auth-step-card";

export type RecoveryCodesNoticeProps = {
  codes: readonly string[];
  onContinue: () => void;
};

type CopyState = "idle" | "copied" | "failed";

/**
 * **Guarde seus códigos de recuperação**: shown once, right after the
 * enrollment. The codes live only in this screen's memory (S3-02).
 */
export function RecoveryCodesNotice({
  codes,
  onContinue,
}: RecoveryCodesNoticeProps) {
  const [kept, setKept] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  async function copyCodes() {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <AuthStepCard
      eyebrow="Primeiro acesso"
      title="Guarde seus códigos de recuperação"
      description={
        <p className="m-0">
          Se você perder o celular, cada código entra uma vez no lugar do app.
          Eles não aparecem de novo: guarde agora em um lugar seguro.
        </p>
      }
    >
      <div className="mt-7 grid gap-4">
        <ul
          aria-label="Códigos de recuperação"
          className="bg-surface-input border-border-strong m-0 grid list-none grid-cols-2 gap-x-4 gap-y-2 rounded-md border p-4"
        >
          {codes.map((code) => (
            <li
              key={code}
              className="text-ink-strong font-mono text-sm tracking-[0.06em]"
            >
              {code}
            </li>
          ))}
        </ul>

        <Button
          type="button"
          variant="secondary"
          onClick={() => void copyCodes()}
        >
          Copiar códigos
        </Button>
        {copyState === "copied" ? (
          <Banner tone="success" role="status">
            Códigos copiados.
          </Banner>
        ) : null}
        {copyState === "failed" ? (
          <Banner tone="warning" role="status">
            Não foi possível copiar. Selecione os códigos e copie.
          </Banner>
        ) : null}

        <label className="text-ink flex items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={kept}
            onChange={(event) => setKept(event.target.checked)}
            className="accent-brand h-4 w-4"
          />
          Guardei os códigos em um lugar seguro
        </label>

        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          disabled={!kept}
          onClick={onContinue}
        >
          Continuar
        </Button>
      </div>
    </AuthStepCard>
  );
}
