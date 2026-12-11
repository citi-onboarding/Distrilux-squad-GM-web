import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { DataTable, type DataTableColumn } from "@/shared/ui/data-table";

import { MANAGED_ROLE_LABELS, type ManagedUser } from "../types/user";

export type UsersTableProps = {
  users: readonly ManagedUser[];
  currentUserId: string;
  busyUserId: string | null;
  onEditRole: (user: ManagedUser) => void;
  onRequestDeactivate: (user: ManagedUser) => void;
  onReactivate: (user: ManagedUser) => void;
  onRequestResetTwoFactor: (user: ManagedUser) => void;
  onCreateClick: () => void;
};

function usersCountLabel(count: number): string {
  if (count === 1) return "1 usuário cadastrado";
  return `${String(count)} usuários cadastrados`;
}

export function UsersTable({
  users,
  currentUserId,
  busyUserId,
  onEditRole,
  onRequestDeactivate,
  onReactivate,
  onRequestResetTwoFactor,
  onCreateClick,
}: UsersTableProps) {
  const columns: readonly DataTableColumn<ManagedUser>[] = [
    {
      id: "nome",
      header: "Nome",
      render: (user) => {
        const isCurrentUser = user.id === currentUserId;
        return (
          <div className="min-w-[160px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-ink-strong font-semibold">{user.nome}</span>
              {isCurrentUser ? <Badge tone="info">Você</Badge> : null}
            </div>
            {user.mustChangePassword ? (
              <p className="text-ink-muted mt-0.5 mb-0 text-xs">
                Troca de senha pendente no 1º acesso
              </p>
            ) : null}
          </div>
        );
      },
    },
    {
      id: "email",
      header: "E-mail",
      cellClassName: "whitespace-nowrap",
      render: (user) => user.email,
    },
    {
      id: "papel",
      header: "Papel",
      cellClassName: "whitespace-nowrap",
      render: (user) => MANAGED_ROLE_LABELS[user.papel],
    },
    {
      id: "vendedorErp",
      header: "Vendedor do ERP",
      cellClassName: "whitespace-nowrap",
      render: (user) => user.vendedorErp ?? "—",
    },
    {
      id: "twoFactor",
      header: "2FA",
      render: (user) =>
        user.twoFactorEnabled ? (
          <Badge tone="success">Ativo</Badge>
        ) : (
          <Badge tone="warning">Pendente</Badge>
        ),
    },
    {
      id: "status",
      header: "Status",
      render: (user) =>
        user.ativo ? (
          <Badge tone="success">Ativo</Badge>
        ) : (
          <Badge tone="neutral">Inativo</Badge>
        ),
    },
    {
      id: "actions",
      header: "Ações",
      align: "right",
      render: (user) => {
        const isCurrentUser = user.id === currentUserId;
        const isBusy = busyUserId === user.id;

        return (
          <div className="flex flex-nowrap justify-end gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={isCurrentUser || isBusy}
              aria-label={`Alterar papel de ${user.nome}`}
              onClick={() => onEditRole(user)}
            >
              Alterar papel
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={isBusy}
              aria-label={`Zerar 2FA de ${user.nome}`}
              onClick={() => onRequestResetTwoFactor(user)}
            >
              Zerar 2FA
            </Button>
            {user.ativo ? (
              <Button
                size="sm"
                variant="danger"
                disabled={isCurrentUser || isBusy}
                aria-label={`Desativar ${user.nome}`}
                onClick={() => onRequestDeactivate(user)}
              >
                Desativar
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                loading={isBusy}
                aria-label={`Reativar ${user.nome}`}
                onClick={() => onReactivate(user)}
              >
                Reativar
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      caption="Usuários cadastrados no portal"
      columns={columns}
      rows={users}
      getRowKey={(user) => user.id}
      countLabel={usersCountLabel(users.length)}
      minWidthClassName="min-w-[860px]"
      emptyTitle="Nenhum usuário cadastrado"
      emptyDescription="Cadastre o primeiro acesso para liberar o uso do portal."
      emptyAction={
        <Button variant="primary" onClick={onCreateClick}>
          Cadastrar usuário
        </Button>
      }
    />
  );
}
