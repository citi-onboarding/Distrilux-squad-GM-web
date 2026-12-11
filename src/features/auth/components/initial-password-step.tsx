import { useState, type FormEvent } from "react";

import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

import { AuthStepCard } from "./auth-step-card";

const MIN_PASSWORD_LENGTH = 8;

export type InitialPasswordStepProps = {
  onSubmit: (newPassword: string) => void;
  onBack: () => void;
  isSubmitting: boolean;
  errorMessage: string | null;
};

/**
 * First-access forced password replacement shown before 2FA when an account
 * was created with a one-time generated initial password (S3-15).
 */
export function InitialPasswordStep({
  onSubmit,
  onBack,
  isSubmitting,
  errorMessage,
}: InitialPasswordStepProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let nextPasswordError: string | null = null;
    let nextConfirmError: string | null = null;

    if (newPassword.length < MIN_PASSWORD_LENGTH || !newPassword.trim()) {
      nextPasswordError = "A nova senha deve ter pelo menos 8 caracteres.";
    }
    if (confirmPassword !== newPassword) {
      nextConfirmError = "As senhas não conferem.";
    }

    setPasswordError(nextPasswordError);
    setConfirmError(nextConfirmError);
    if (nextPasswordError || nextConfirmError) {
      return;
    }

    onSubmit(newPassword);
  }

  return (
    <AuthStepCard
      eyebrow="Primeiro acesso"
      title="Crie sua nova senha"
      description={
        <p className="m-0">
          Antes de entrar, troque a senha inicial entregue pelo administrador
          por uma senha pessoal de pelo menos 8 caracteres.
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="mt-7 grid gap-4">
        {errorMessage ? (
          <Banner tone="danger" role="alert">
            {errorMessage}
          </Banner>
        ) : null}

        <TextField
          label="Nova senha"
          name="newPassword"
          type={showPasswords ? "text" : "password"}
          value={newPassword}
          onChange={(value) => {
            setNewPassword(value);
            if (passwordError) setPasswordError(null);
          }}
          autoComplete="new-password"
          maxLength={128}
          required
          disabled={isSubmitting}
          error={passwordError ?? undefined}
          helperText="Mínimo de 8 caracteres e diferente da senha inicial."
        />

        <TextField
          label="Confirmar nova senha"
          name="confirmPassword"
          type={showPasswords ? "text" : "password"}
          value={confirmPassword}
          onChange={(value) => {
            setConfirmPassword(value);
            if (confirmError) setConfirmError(null);
          }}
          autoComplete="new-password"
          maxLength={128}
          required
          disabled={isSubmitting}
          error={confirmError ?? undefined}
        />

        <label className="text-ink-muted flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showPasswords}
            onChange={(event) => setShowPasswords(event.target.checked)}
            className="accent-brand h-4 w-4"
          />
          Mostrar senhas
        </label>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={isSubmitting}
        >
          Salvar nova senha
        </Button>

        <Button
          type="button"
          variant="ghost"
          fullWidth
          disabled={isSubmitting}
          onClick={onBack}
        >
          Voltar para entrar
        </Button>
      </form>
    </AuthStepCard>
  );
}
