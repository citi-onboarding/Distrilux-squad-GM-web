import { useState } from "react";

import {
  useCreateUserMutation,
  useResetUserTwoFactorMutation,
  useUpdateUserMutation,
  useUsersQuery,
} from "@/features/users/api/users-queries";
import { CreateUserDialog } from "@/features/users/components/create-user-dialog";
import { EditRoleDialog } from "@/features/users/components/edit-role-dialog";
import { UsersTable } from "@/features/users/components/users-table";
import { resolveUserMutationError } from "@/features/users/lib/user-error-message";
import {
  MANAGED_ROLE_LABELS,
  type ManagedUser,
} from "@/features/users/types/user";
import { Banner, type BannerTone } from "@/shared/ui/banner";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LoadingState } from "@/shared/ui/loading-state";
import { PageHeader } from "@/shared/ui/page-header";
import { Dialog } from "@/shared/ui/dialog";

import { useApiClient } from "../api-client";

export type UsersPageProps = {
  currentUserId: string;
};

type FeedbackState = {
  tone: BannerTone;
  message: string;
};

function revokedSessionsPhrase(count: number): string {
  if (count === 0) return "Nenhuma sessão aberta precisou ser encerrada.";
  if (count === 1) return "1 sessão aberta foi encerrada.";
  return `${String(count)} sessões abertas foram encerradas.`;
}

// Administrator user management screen (S3-15). Uses no ERP customer balances
// or sync status, so it never renders the outdated-data warning.
export function UsersPage({ currentUserId }: UsersPageProps) {
  const apiClient = useApiClient();
  const usersQuery = useUsersQuery(apiClient);
  const createMutation = useCreateUserMutation(apiClient);
  const updateMutation = useUpdateUserMutation(apiClient);
  const resetTwoFactorMutation = useResetUserTwoFactorMutation(apiClient);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [deactivatingUser, setDeactivatingUser] = useState<ManagedUser | null>(
    null,
  );
  const [resettingUser, setResettingUser] = useState<ManagedUser | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);

  const erpSellers = usersQuery.data?.erpSellers ?? [];

  async function handleConfirmDeactivate() {
    if (!deactivatingUser) return;
    setDialogError(null);
    try {
      const result = await updateMutation.mutateAsync({
        id: deactivatingUser.id,
        ativo: false,
      });
      setFeedback({
        tone: "success",
        message: `Acesso de ${result.user.nome} desativado. ${revokedSessionsPhrase(result.revokedSessions)}`,
      });
      setDeactivatingUser(null);
    } catch (error) {
      setDialogError(
        resolveUserMutationError(
          error,
          "Não foi possível desativar o usuário agora. Tente novamente.",
        ),
      );
    }
  }

  async function handleReactivate(user: ManagedUser) {
    setFeedback(null);
    setReactivatingId(user.id);
    try {
      const result = await updateMutation.mutateAsync({
        id: user.id,
        ativo: true,
      });
      setFeedback({
        tone: "success",
        message: `Acesso de ${result.user.nome} reativado.`,
      });
    } catch (error) {
      setFeedback({
        tone: "danger",
        message: resolveUserMutationError(
          error,
          "Não foi possível reativar o usuário agora. Tente novamente.",
        ),
      });
    } finally {
      setReactivatingId(null);
    }
  }

  async function handleConfirmResetTwoFactor() {
    if (!resettingUser) return;
    setDialogError(null);
    try {
      const result = await resetTwoFactorMutation.mutateAsync(resettingUser.id);
      setFeedback({
        tone: "success",
        message: `2FA de ${result.user.nome} zerado. No próximo login será obrigatório cadastrar o app autenticador de novo. ${revokedSessionsPhrase(result.revokedSessions)}`,
      });
      setResettingUser(null);
    } catch (error) {
      setDialogError(
        resolveUserMutationError(
          error,
          "Não foi possível zerar o 2FA agora. Tente novamente.",
        ),
      );
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <PageHeader
        kicker="Administração (TI)"
        title="Usuários"
        subtitle="Cadastre acessos, ajuste papéis e vínculos do ERP, desative contas e zere o 2FA de quem perdeu o celular."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setFeedback(null);
              setCreateOpen(true);
            }}
          >
            Cadastrar usuário
          </Button>
        }
      />

      {feedback ? (
        <Banner
          tone={feedback.tone}
          role={feedback.tone === "danger" ? "alert" : "status"}
        >
          {feedback.message}
        </Banner>
      ) : null}

      {usersQuery.isError ? (
        <EmptyState
          description="Não foi possível carregar a lista de usuários."
          action={
            <Button variant="primary" onClick={() => void usersQuery.refetch()}>
              Tentar novamente
            </Button>
          }
        />
      ) : usersQuery.data === undefined ? (
        <LoadingState message="Carregando usuários..." />
      ) : (
        <UsersTable
          users={usersQuery.data.users}
          currentUserId={currentUserId}
          busyUserId={reactivatingId}
          onEditRole={(user) => {
            setFeedback(null);
            setEditingUser(user);
          }}
          onRequestDeactivate={(user) => {
            setFeedback(null);
            setDialogError(null);
            setDeactivatingUser(user);
          }}
          onReactivate={(user) => void handleReactivate(user)}
          onRequestResetTwoFactor={(user) => {
            setFeedback(null);
            setDialogError(null);
            setResettingUser(user);
          }}
          onCreateClick={() => {
            setFeedback(null);
            setCreateOpen(true);
          }}
        />
      )}

      <CreateUserDialog
        open={createOpen}
        erpSellers={erpSellers}
        isSubmitting={createMutation.isPending}
        onSubmit={(input) => createMutation.mutateAsync(input)}
        onClose={() => setCreateOpen(false)}
      />

      <EditRoleDialog
        user={editingUser}
        erpSellers={erpSellers}
        isSubmitting={updateMutation.isPending}
        onSubmit={async ({ id, papel, vendedorErp }) => {
          const result = await updateMutation.mutateAsync({
            id,
            papel,
            vendedorErp,
          });
          setFeedback({
            tone: "success",
            message: `Papel de ${result.user.nome} atualizado para ${MANAGED_ROLE_LABELS[result.user.papel]}.`,
          });
        }}
        onClose={() => setEditingUser(null)}
      />

      <Dialog
        open={deactivatingUser !== null}
        onClose={() => {
          if (!updateMutation.isPending) {
            setDeactivatingUser(null);
            setDialogError(null);
          }
        }}
        title="Desativar usuário"
        description={
          deactivatingUser
            ? `Tem certeza que deseja desativar o acesso de ${deactivatingUser.nome} (${deactivatingUser.email})?`
            : undefined
        }
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={updateMutation.isPending}
              onClick={() => {
                setDeactivatingUser(null);
                setDialogError(null);
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={updateMutation.isPending}
              onClick={() => void handleConfirmDeactivate()}
            >
              Confirmar desativação
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          {dialogError ? (
            <Banner tone="danger" role="alert">
              {dialogError}
            </Banner>
          ) : null}
          <p className="text-ink m-0 text-sm leading-relaxed">
            Todas as sessões abertas desta pessoa serão encerradas imediatamente
            e novos logins serão bloqueados até que o acesso seja reativado.
          </p>
        </div>
      </Dialog>

      <Dialog
        open={resettingUser !== null}
        onClose={() => {
          if (!resetTwoFactorMutation.isPending) {
            setResettingUser(null);
            setDialogError(null);
          }
        }}
        title="Zerar 2FA"
        description={
          resettingUser
            ? `Zerar a verificação em duas etapas de ${resettingUser.nome} (${resettingUser.email})?`
            : undefined
        }
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={resetTwoFactorMutation.isPending}
              onClick={() => {
                setResettingUser(null);
                setDialogError(null);
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={resetTwoFactorMutation.isPending}
              onClick={() => void handleConfirmResetTwoFactor()}
            >
              Confirmar reset de 2FA
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          {dialogError ? (
            <Banner tone="danger" role="alert">
              {dialogError}
            </Banner>
          ) : null}
          <p className="text-ink m-0 text-sm leading-relaxed">
            A chave atual, os códigos de recuperação e as sessões abertas serão
            invalidados. No próximo login, a pessoa será obrigada a cadastrar o
            app autenticador novamente.
          </p>
        </div>
      </Dialog>
    </div>
  );
}
