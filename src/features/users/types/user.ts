export const MANAGED_USER_ROLES = [
  "VENDEDOR",
  "GERENTE",
  "FINANCEIRO",
  "ADMINISTRADOR",
] as const;

export type ManagedUserRole = (typeof MANAGED_USER_ROLES)[number];

export const MANAGED_ROLE_LABELS: Record<ManagedUserRole, string> = {
  VENDEDOR: "Vendedor",
  GERENTE: "Gerente comercial",
  FINANCEIRO: "Financeiro",
  ADMINISTRADOR: "Administrador (TI)",
};

export const MANAGED_ROLE_OPTIONS = MANAGED_USER_ROLES.map((role) => ({
  value: role,
  label: MANAGED_ROLE_LABELS[role],
}));

export type ManagedUser = {
  id: string;
  nome: string;
  email: string;
  papel: ManagedUserRole;
  vendedorErp: string | null;
  ativo: boolean;
  mustChangePassword: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
};

export type UsersListResponse = {
  users: ManagedUser[];
  erpSellers: string[];
};

export type CreateUserInput = {
  nome: string;
  email: string;
  papel: ManagedUserRole;
  vendedorErp: string | null;
};

export type CreateUserResponse = {
  user: ManagedUser;
  /** Shown once inside the creation dialog; never persisted. */
  initialPassword: string;
};

export type UpdateUserInput = {
  id: string;
  papel?: ManagedUserRole;
  vendedorErp?: string | null;
  ativo?: boolean;
};

export type UpdateUserResponse = {
  user: ManagedUser;
  revokedSessions: number;
};

export type ResetUserTwoFactorResponse = {
  user: ManagedUser;
  revokedSessions: number;
  deletedRecoveryCodes: number;
  endedChallenges: number;
};
