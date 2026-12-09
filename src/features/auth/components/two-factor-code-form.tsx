import { useState, type FormEvent } from "react";

import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

import {
  normalizeRecoveryCode,
  RECOVERY_CODE_FORMAT_MESSAGE,
} from "../lib/recovery-code";
import {
  isSixDigitCode,
  SIX_DIGITS_MESSAGE,
  useCodeField,
} from "../lib/use-code-field";
import { AuthStepCard } from "./auth-step-card";

export type TwoFactorCodeInput = { code: string } | { recoveryCode: string };

export type TwoFactorCodeFormProps = {
  onSubmit: (input: TwoFactorCodeInput) => void;
  onBack: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  /** Grows with each refused code: the field is cleared for another try. */
  failureCount?: number;
};

/** **Digite o código**: the authenticator code, or a recovery code. */
export function TwoFactorCodeForm({
  onSubmit,
  onBack,
  isSubmitting = false,
  errorMessage = null,
  failureCount = 0,
}: TwoFactorCodeFormProps) {
  const [mode, setMode] = useState<"app" | "recovery">("app");
  const field = useCodeField(failureCount);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = field.value.trim();

    if (mode === "app") {
      if (!isSixDigitCode(typed)) {
        field.refuse(SIX_DIGITS_MESSAGE);
        return;
      }
      onSubmit({ code: typed });
      return;
    }

    if (!typed) {
      field.refuse("Digite um dos seus códigos de recuperação.");
      return;
    }
    const recoveryCode = normalizeRecoveryCode(typed);
    if (!recoveryCode) {
      field.refuse(RECOVERY_CODE_FORMAT_MESSAGE);
      return;
    }
    onSubmit({ recoveryCode });
  }

  function switchMode() {
    setMode((current) => (current === "app" ? "recovery" : "app"));
    field.clear();
  }

  return (
    <AuthStepCard
      eyebrow="Verificação em duas etapas"
      title="Digite o código"
      description={
        mode === "app" ? (
          <p className="m-0">
            Abra o app autenticador no celular e digite os 6 dígitos de
            DistriLux.
          </p>
        ) : (
          <p className="m-0">
            Digite um dos códigos que você guardou no primeiro acesso. Cada
            código vale uma vez só.
          </p>
        )
      }
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-7 grid gap-4"
        aria-label="Verificação em duas etapas"
      >
        {errorMessage ? <Banner tone="danger">{errorMessage}</Banner> : null}

        {mode === "app" ? (
          <TextField
            key="app"
            label="Código de 6 dígitos"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            value={field.value}
            onChange={field.change}
            error={field.error}
            required
            disabled={isSubmitting}
          />
        ) : (
          <TextField
            key="recovery"
            label="Código de recuperação"
            name="recoveryCode"
            autoComplete="off"
            maxLength={40}
            placeholder="ABCDE-FGH23"
            value={field.value}
            onChange={field.change}
            error={field.error}
            required
            disabled={isSubmitting}
          />
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={isSubmitting}
          className="mt-2"
        >
          {isSubmitting ? "Verificando..." : "Confirmar"}
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={switchMode}
          disabled={isSubmitting}
        >
          {mode === "app"
            ? "Usar um código de recuperação"
            : "Usar o código do app"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          disabled={isSubmitting}
        >
          Voltar para o e-mail e a senha
        </Button>
      </form>
    </AuthStepCard>
  );
}
