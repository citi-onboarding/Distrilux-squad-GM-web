import { useId, useState, type FormEvent } from "react";

import { Banner } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { Dialog } from "@/shared/ui/dialog";
import { SelectField } from "@/shared/ui/select-field";

import { resolveUserMutationError } from "../lib/user-error-message";
import {
  MANAGED_ROLE_OPTIONS,
  type ManagedUser,
  type ManagedUserRole,
} from "../types/user";
import { ErpSellerInput } from "./erp-seller-input";

export type EditRoleDialogProps = {
  user: ManagedUser | null;
  erpSellers: readonly string[];
  isSubmitting: boolean;
  onSubmit: (input: {
    id: string;
    papel: ManagedUserRole;
    vendedorErp: string | null;
  }) => Promise<void>;
  onClose: () => void;
};

function EditRoleDialogContent({
  user,
  erpSellers,
  isSubmitting,
  onSubmit,
  onClose,
}: Omit<EditRoleDialogProps, "user"> & { user: ManagedUser }) {
  const formId = useId();
  const [papel, setPapel] = useState<ManagedUserRole>(user.papel);
  const [vendedorErp, setVendedorErp] = useState(user.vendedorErp ?? "");
  const [sellerError, setSellerError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedSeller = vendedorErp.trim();
    if (papel === "VENDEDOR" && !trimmedSeller) {
      setSellerError("Informe o nome do vendedor no ERP.");
      return;
    }

    setSellerError(null);
    setSubmitError(null);
    try {
      await onSubmit({
        id: user.id,
        papel,
        vendedorErp: papel === "VENDEDOR" ? trimmedSeller : null,
      });
      onClose();
    } catch (error) {
      setSubmitError(
        resolveUserMutationError(
          error,
          "Não foi possível atualizar o papel agora. Tente novamente.",
        ),
      );
    }
  }

  return (
    <Dialog
      open
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title="Alterar papel"
      description={`Defina o papel de acesso para ${user.nome} (${user.email}).`}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            loading={isSubmitting}
          >
            Salvar alterações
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
        ) : user.vendedorErp ? (
          <p className="text-ink-muted m-0 text-sm">
            O vínculo com o vendedor do ERP ({user.vendedorErp}) será removido
            ao salvar este papel.
          </p>
        ) : null}
      </form>
    </Dialog>
  );
}

export function EditRoleDialog({
  user,
  erpSellers,
  isSubmitting,
  onSubmit,
  onClose,
}: EditRoleDialogProps) {
  if (!user) {
    return null;
  }

  return (
    <EditRoleDialogContent
      key={user.id}
      user={user}
      erpSellers={erpSellers}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      onClose={onClose}
    />
  );
}
