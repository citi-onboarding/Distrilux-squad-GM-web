import { useId, useState, type FormEvent } from "react";

import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Dialog } from "@/shared/ui/dialog";
import { SelectField } from "@/shared/ui/select-field";
import { TextField } from "@/shared/ui/text-field";

import { resolveUserMutationError } from "../lib/user-error-message";
import {
  MANAGED_ROLE_OPTIONS,
  type CreateUserInput,
  type CreateUserResponse,
  type ManagedUserRole,
} from "../types/user";
import { ErpSellerInput } from "./erp-seller-input";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type CopyState = "idle" | "copied" | "failed";

export type CreateUserDialogProps = {
  open: boolean;
  erpSellers: readonly string[];
  isSubmitting: boolean;
  onSubmit: (input: CreateUserInput) => Promise<CreateUserResponse>;
  onClose: () => void;
};

/**
 * **Cadastrar usuário** modal (S3-15). After creation, reveals the generated
 * initial password once in memory and clears it as soon as the modal closes.
 */
export function CreateUserDialog({
  open,
  erpSellers,
  isSubmitting,
  onSubmit,
  onClose,
}: CreateUserDialogProps) {
  const formId = useId();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [papel, setPapel] = useState<ManagedUserRole>("VENDEDOR");
  const [vendedorErp, setVendedorErp] = useState("");
  const [nomeError, setNomeError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [sellerError, setSellerError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreateUserResponse | null>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  function resetAndClose() {
    if (isSubmitting) return;
    setNome("");
    setEmail("");
    setPapel("VENDEDOR");
    setVendedorErp("");
    setNomeError(null);
    setEmailError(null);
    setSellerError(null);
    setSubmitError(null);
    setCreated(null);
    setCopyState("idle");
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = nome.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedSeller = vendedorErp.trim();

    const nextNomeError = trimmedName ? null : "Informe o nome completo.";
    const nextEmailError = !trimmedEmail
      ? "Informe o e-mail de acesso."
      : EMAIL_PATTERN.test(trimmedEmail)
        ? null
        : "Informe um e-mail válido.";
    const nextSellerError =
      papel === "VENDEDOR" && !trimmedSeller
        ? "Informe o nome do vendedor no ERP."
        : null;

    setNomeError(nextNomeError);
    setEmailError(nextEmailError);
    setSellerError(nextSellerError);
    setSubmitError(null);

    if (nextNomeError || nextEmailError || nextSellerError) {
      return;
    }

    try {
      const response = await onSubmit({
        nome: trimmedName,
        email: trimmedEmail,
        papel,
        vendedorErp: papel === "VENDEDOR" ? trimmedSeller : null,
      });
      setCreated(response);
      setCopyState("idle");
    } catch (error) {
      setSubmitError(
        resolveUserMutationError(
          error,
          "Não foi possível cadastrar o usuário agora. Tente novamente.",
        ),
      );
    }
  }

  async function handleCopyPassword(password: string) {
    try {
      await navigator.clipboard.writeText(password);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  if (created) {
    return (
      <Dialog
        open={open}
        onClose={resetAndClose}
        title="Usuário cadastrado"
        description={`O acesso de ${created.user.nome} (${created.user.email}) foi criado.`}
        footer={
          <Button type="button" variant="primary" onClick={resetAndClose}>
            Concluir
          </Button>
        }
      >
        <div className="grid gap-4">
          <Banner tone="warning" role="status">
            Esta senha inicial é mostrada apenas uma vez. Entregue em particular
            para a pessoa: ela precisará trocar a senha e cadastrar o app
            autenticador no primeiro acesso.
          </Banner>

          <div className="bg-surface-input border-border-strong rounded-md border p-4">
            <p className="text-ink-subtle m-0 text-xs font-bold tracking-[0.06em] uppercase">
              Senha inicial
            </p>
            <p
              data-testid="generated-initial-password"
              className="text-ink-strong mt-1.5 mb-0 font-mono text-base font-bold break-all select-all"
            >
              {created.initialPassword}
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => void handleCopyPassword(created.initialPassword)}
          >
            Copiar senha
          </Button>

          {copyState === "copied" ? (
            <Banner tone="success" role="status">
              Senha inicial copiada.
            </Banner>
          ) : null}
          {copyState === "failed" ? (
            <Banner tone="warning" role="status">
              Não foi possível copiar automaticamente. Selecione a senha acima e
              copie manualmente.
            </Banner>
          ) : null}
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={resetAndClose}
      title="Cadastrar usuário"
      description="Uma senha inicial aleatória será gerada ao salvar e exibida uma única vez."
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={resetAndClose}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            loading={isSubmitting}
          >
            Cadastrar
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="grid gap-4"
      >
        {submitError ? (
          <Banner tone="danger" role="alert">
            {submitError}
          </Banner>
        ) : null}

        <TextField
          label="Nome"
          name="nome"
          value={nome}
          onChange={(value) => {
            setNome(value);
            if (nomeError) setNomeError(null);
          }}
          placeholder="Ex.: Carla Menezes"
          maxLength={160}
          required
          disabled={isSubmitting}
          error={nomeError ?? undefined}
        />

        <TextField
          label="E-mail"
          name="email"
          type="email"
          value={email}
          onChange={(value) => {
            setEmail(value);
            if (emailError) setEmailError(null);
          }}
          placeholder="carla.menezes@distrilux.com.br"
          autoComplete="off"
          required
          disabled={isSubmitting}
          error={emailError ?? undefined}
        />

        <SelectField
          label="Papel"
          name="papel"
          value={papel}
          onChange={(nextValue) => {
            const nextRole = nextValue as ManagedUserRole;
            setPapel(nextRole);
            if (nextRole !== "VENDEDOR") {
              setSellerError(null);
            }
          }}
          options={MANAGED_ROLE_OPTIONS}
          required
          disabled={isSubmitting}
        />

        {papel === "VENDEDOR" ? (
          <ErpSellerInput
            value={vendedorErp}
            onChange={(value) => {
              setVendedorErp(value);
              if (sellerError) setSellerError(null);
            }}
            suggestions={erpSellers}
            error={sellerError ?? undefined}
            disabled={isSubmitting}
          />
        ) : null}
      </form>
    </Dialog>
  );
}
