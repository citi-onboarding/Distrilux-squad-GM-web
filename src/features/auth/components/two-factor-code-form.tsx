import { useState, type FormEvent } from "react";

import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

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

const SIX_DIGITS = /^\d{6}$/;

/** **Digite o código**: the authenticator code, or a recovery code. */
export function TwoFactorCodeForm({
  onSubmit,
  onBack,
  isSubmitting = false,
  errorMessage = null,
  failureCount = 0,
}: TwoFactorCodeFormProps) {
  const [mode, setMode] = useState<"app" | "recovery">("app");
  const [value, setValue] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);

  const [seenFailures, setSeenFailures] = useState(failureCount);

  // A refused code clears the field for another try (adjusting state while
  // rendering, as React recommends, instead of an effect).
  if (failureCount !== seenFailures) {
    setSeenFailures(failureCount);
    setValue("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = value.trim();

    if (mode === "app") {
      if (!SIX_DIGITS.test(typed)) {
        setFieldError("Digite os 6 números que aparecem no app.");
        return;
      }
      onSubmit({ code: typed });
      return;
    }

    if (!typed) {
      setFieldError("Digite um dos seus códigos de recuperação.");
      return;
    }
    onSubmit({ recoveryCode: typed });
  }

  function switchMode() {
    setMode((current) => (current === "app" ? "recovery" : "app"));
    setValue("");
    setFieldError(undefined);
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
            value={value}
            onChange={(next) => {
              setValue(next);
              setFieldError(undefined);
            }}
            error={fieldError}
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
            value={value}
            onChange={(next) => {
              setValue(next);
              setFieldError(undefined);
            }}
            error={fieldError}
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
