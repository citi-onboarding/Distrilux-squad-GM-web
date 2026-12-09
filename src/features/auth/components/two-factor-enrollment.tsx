import { QRCodeSVG } from "qrcode.react";
import { useState, type FormEvent } from "react";

import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

import { groupKey } from "../lib/group-key";
import { TWO_FACTOR_MESSAGES } from "../lib/two-factor-failure";
import type { TwoFactorSetup } from "../types/auth";
import { AuthStepCard } from "./auth-step-card";

export type TwoFactorEnrollmentProps = {
  /** The QR code address and the key; absent while preparing or after a failure. */
  setup: TwoFactorSetup | undefined;
  /** Why the key could not be prepared; `null` while it is fine. */
  setupError: "unavailable" | "challenge-ended" | null;
  onRetrySetup: () => void;
  onSubmit: (code: string) => void;
  onBack: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  /** Grows with each refused code: the field is cleared for another try. */
  failureCount?: number;
};

const SIX_DIGITS = /^\d{6}$/;
const QR_CODE_NAME = "QR code para cadastrar o DistriLux no app autenticador";

/** **Cadastre o app autenticador**: the first access, with the QR code and the key. */
export function TwoFactorEnrollment({
  setup,
  setupError,
  onRetrySetup,
  onSubmit,
  onBack,
  isSubmitting = false,
  errorMessage = null,
  failureCount = 0,
}: TwoFactorEnrollmentProps) {
  const [code, setCode] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [seenFailures, setSeenFailures] = useState(failureCount);

  // A refused code clears the field for another try (adjusting state while
  // rendering, as React recommends, instead of an effect).
  if (failureCount !== seenFailures) {
    setSeenFailures(failureCount);
    setCode("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = code.trim();
    if (!SIX_DIGITS.test(typed)) {
      setFieldError("Digite os 6 números que aparecem no app.");
      return;
    }
    onSubmit(typed);
  }

  return (
    <AuthStepCard
      eyebrow="Primeiro acesso"
      title="Cadastre o app autenticador"
      description={
        <ol className="m-0 grid list-decimal gap-1.5 pl-5">
          <li>
            Instale um app autenticador no celular, como o Google Authenticator
            ou o Microsoft Authenticator.
          </li>
          <li>
            No app, adicione uma conta e leia o QR code. Se não conseguir ler,
            digite a chave.
          </li>
          <li>Digite o código de 6 dígitos que o app mostrar.</li>
        </ol>
      }
    >
      {setupError === "unavailable" ? (
        <div className="mt-7 grid gap-4">
          <Banner tone="danger">
            Não foi possível preparar o cadastro. Tente novamente.
          </Banner>
          <Button type="button" variant="primary" onClick={onRetrySetup}>
            Tentar de novo
          </Button>
          <Button type="button" variant="ghost" onClick={onBack}>
            Voltar para o e-mail e a senha
          </Button>
        </div>
      ) : null}

      {setupError === "challenge-ended" ? (
        <div className="mt-7 grid gap-4">
          <Banner tone="danger">{TWO_FACTOR_MESSAGES.challengeEnded}</Banner>
          <Button type="button" variant="primary" onClick={onBack}>
            Voltar para o e-mail e a senha
          </Button>
        </div>
      ) : null}

      {setupError === null && !setup ? (
        <p role="status" className="text-ink-muted mt-7 text-sm">
          Preparando o cadastro...
        </p>
      ) : null}

      {setup ? (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-7 grid gap-4"
          aria-label="Cadastro do app autenticador"
        >
          {errorMessage ? <Banner tone="danger">{errorMessage}</Banner> : null}

          <div className="flex flex-col items-center gap-3">
            {/* White around the code, whatever the theme, so every camera reads it. */}
            <div className="rounded-md bg-white p-3">
              <QRCodeSVG
                value={setup.otpauthUri}
                size={176}
                bgColor="#FFFFFF"
                fgColor="#000000"
                role="img"
                aria-label={QR_CODE_NAME}
              />
            </div>
            <div className="text-center">
              <p className="text-ink-muted m-0 text-[13px] font-semibold">
                Chave para digitar
              </p>
              <code className="text-ink-strong mt-1 block font-mono text-sm tracking-[0.08em] break-all">
                {groupKey(setup.secret)}
              </code>
            </div>
          </div>

          <TextField
            label="Código de 6 dígitos"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(next) => {
              setCode(next);
              setFieldError(undefined);
            }}
            error={fieldError}
            required
            disabled={isSubmitting}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isSubmitting}
            className="mt-2"
          >
            {isSubmitting ? "Ativando..." : "Ativar e entrar"}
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
      ) : null}
    </AuthStepCard>
  );
}
