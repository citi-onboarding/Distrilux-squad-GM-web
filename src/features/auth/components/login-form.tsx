import { useState, type FormEvent } from "react";

import { Banner } from "@/shared/ui/banner";
import { BrandMark } from "@/shared/ui/brand-mark";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { TextField } from "@/shared/ui/text-field";

import type { LoginCredentials } from "../types/auth";

export type LoginFormProps = {
  onSubmit: (credentials: LoginCredentials) => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({
  onSubmit,
  isSubmitting = false,
  errorMessage = null,
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [passwordError, setPasswordError] = useState<string | undefined>(
    undefined,
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedEmail = email.trim();
    let nextEmailError: string | undefined;
    let nextPasswordError: string | undefined;

    if (!trimmedEmail) {
      nextEmailError = "Informe seu e-mail.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextEmailError = "Informe um e-mail válido.";
    }

    if (!password) {
      nextPasswordError = "Informe sua senha.";
    }

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError || nextPasswordError) {
      return;
    }

    onSubmit({ email: trimmedEmail, password });
  }

  return (
    <main className="ds-canvas flex min-h-screen w-full flex-wrap overflow-x-clip">
      <section className="bg-background-deep text-ink-strong relative flex w-full min-w-0 flex-[1_1_100%] flex-col justify-between gap-10 overflow-hidden px-4 py-8 sm:gap-12 sm:px-14 sm:py-12 lg:flex-[1_1_440px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(circle at 80% 75%, rgba(242, 183, 5, 0.24), rgba(242, 183, 5, 0) 48%), radial-gradient(circle at 0% 0%, rgba(28, 78, 156, 0.4), rgba(28, 78, 156, 0) 60%)",
          }}
        />

        <div className="relative z-10">
          <BrandMark
            size="md"
            subtitle="Distribuidora de materiais elétricos"
          />
        </div>

        <div className="relative z-10 max-w-[540px]">
          <div className="bg-brand mb-6 h-1 w-12 rounded-xs" />
          <h1 className="font-display text-ink-strong m-0 text-[32px] leading-[1.05] font-bold tracking-[-0.01em] break-words drop-shadow-[0_4px_30px_rgba(0,0,0,0.5)] sm:text-[56px] sm:leading-none">
            Portal DistriLux: pedidos, crédito e carteira no mesmo lugar.
          </h1>
          <p className="text-ink-secondary mt-5 text-[17px] leading-relaxed">
            O portal lê o ERP, mostra o limite disponível antes de cada pedido e
            avisa quando um cliente está deixando de comprar.
          </p>
        </div>

        <ul className="relative z-10 m-0 grid max-w-[540px] list-none gap-4 p-0">
          <li className="flex items-center gap-3.5">
            <span className="border-border-elevated text-brand flex h-9 w-9 flex-none items-center justify-center rounded-full border">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M5 12l5 5 9-10" />
              </svg>
            </span>
            <span className="text-ink text-sm sm:text-base">
              Limite de crédito calculado e visível em cada pedido
            </span>
          </li>
          <li className="flex items-center gap-3.5">
            <span className="border-border-elevated text-brand flex h-9 w-9 flex-none items-center justify-center rounded-full border">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M20 11a8 8 0 0 0-14.5-4.5L4 8" />
                <path d="M4 3v5h5" />
                <path d="M4 13a8 8 0 0 0 14.5 4.5L20 16" />
                <path d="M20 21v-5h-5" />
              </svg>
            </span>
            <span className="text-ink text-sm sm:text-base">
              Dados sincronizados com o ERP pelo menos a cada hora
            </span>
          </li>
          <li className="flex items-center gap-3.5">
            <span className="border-border-elevated text-brand flex h-9 w-9 flex-none items-center justify-center rounded-full border">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h5" />
                <path d="M14 3l5 5v3" />
                <circle cx="16.5" cy="16.5" r="3" />
                <path d="M21 21l-2.3-2.3" />
              </svg>
            </span>
            <span className="text-ink text-sm sm:text-base">
              Documentos dos clientes lidos e triados por um agente
            </span>
          </li>
        </ul>
      </section>

      <section className="flex w-full min-w-0 flex-[1_1_100%] items-center justify-center px-4 py-8 sm:px-6 sm:py-12 lg:flex-[1_1_440px]">
        <Card
          variant="glass"
          className="ds-fade w-full max-w-[440px] p-6 sm:p-9"
          padding="none"
        >
          <p className="text-ink-subtle text-xs font-bold tracking-[0.07em] uppercase">
            Acesso ao portal
          </p>
          <h2 className="text-ink-strong mt-2 text-[28px] font-bold">Entrar</h2>
          <p className="text-ink-muted mt-2 text-sm leading-relaxed">
            Informe seu e-mail corporativo e senha para acessar sua área.
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-7 grid gap-4"
            aria-label="Formulário de entrada no portal"
          >
            {errorMessage ? (
              <Banner tone="danger">{errorMessage}</Banner>
            ) : null}

            <TextField
              label="E-mail"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nome@distrilux.dev"
              value={email}
              onChange={(value) => {
                setEmail(value);
                if (emailError) {
                  setEmailError(undefined);
                }
              }}
              error={emailError}
              required
              disabled={isSubmitting}
            />

            <TextField
              label="Senha"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Digite sua senha"
              value={password}
              onChange={(value) => {
                setPassword(value);
                if (passwordError) {
                  setPasswordError(undefined);
                }
              }}
              error={passwordError}
              required
              disabled={isSubmitting}
              trailingAction={
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  disabled={isSubmitting}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={showPassword}
                  className="text-ink-muted hover:text-ink-strong flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {showPassword ? (
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C6.5 20 2 15.5 1 12c.73-2.55 2.57-5.05 5.12-6.56" />
                      <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c5.5 0 10 4.5 11 8a11.77 11.77 0 0 1-2.16 3.59" />
                      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                      <path d="M1 1l22 22" />
                    </svg>
                  ) : (
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              }
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={isSubmitting}
              className="mt-2"
            >
              {isSubmitting ? "Entrando..." : "Entrar"}
            </Button>
          </form>
        </Card>
      </section>
    </main>
  );
}
