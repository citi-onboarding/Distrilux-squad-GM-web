export const USER_ROLES = [
  "VENDEDOR",
  "GERENTE",
  "FINANCEIRO",
  "ADMINISTRADOR",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type PortalSectionId =
  | "clientes"
  | "risco"
  | "importar"
  | "pedidos"
  | "painel"
  | "contratos"
  | "fila"
  | "usuarios"
  | "carga"
  | "sync";

export type PortalRoutePath = `/${PortalSectionId}`;

export type PortalNavigationItem = {
  id: PortalSectionId;
  label: string;
  to: PortalRoutePath;
};

export type AuthenticatedUser = {
  id: string;
  nome: string;
  email: string;
  papel: UserRole;
  vendedorErp: string | null;
};

export type LoginCredentials = {
  email: string;
  password: string;
};

/** A correct password answers this, never a session (S3-02). */
export type LoginChallenge = {
  /** Opaque, valid for 5 minutes; kept only in the screen's memory. */
  challenge: string;
  expiresAt: string;
  /** `change-password`: first access with initial password; `enroll`: register 2FA; `verify`: type the authenticator code. */
  next: "change-password" | "enroll" | "verify";
};

export type InitialPasswordChangeInput = {
  challenge: string;
  newPassword: string;
};

export type TwoFactorSetup = {
  otpauthUri: string;
  /** The same key in Base32, for typing in the app. */
  secret: string;
};

export type TwoFactorCode =
  | { challenge: string; code: string }
  | { challenge: string; recoveryCode: string };

export type EnrolledSession = {
  user: AuthenticatedUser;
  /** Shown once on the screen, never stored. */
  recoveryCodes: string[];
};

export const PORTAL_ROLE_LABELS: Record<UserRole, string> = {
  VENDEDOR: "Vendedor",
  GERENTE: "Gerente comercial",
  FINANCEIRO: "Financeiro",
  ADMINISTRADOR: "Administrador (TI)",
};

export const ROLE_NAVIGATION_ITEMS: Record<
  UserRole,
  readonly PortalNavigationItem[]
> = {
  VENDEDOR: [
    { id: "clientes", label: "Clientes", to: "/clientes" },
    { id: "risco", label: "Clientes em risco", to: "/risco" },
    { id: "importar", label: "Triagem de documentos", to: "/importar" },
    { id: "pedidos", label: "Meus pedidos", to: "/pedidos" },
  ],
  GERENTE: [
    { id: "painel", label: "Painel do comercial", to: "/painel" },
    { id: "risco", label: "Clientes em risco", to: "/risco" },
    { id: "contratos", label: "Contratos e avisos", to: "/contratos" },
    { id: "clientes", label: "Clientes", to: "/clientes" },
    { id: "importar", label: "Triagem de documentos", to: "/importar" },
    { id: "pedidos", label: "Pedidos", to: "/pedidos" },
    { id: "sync", label: "Sincronização com o ERP", to: "/sync" },
  ],
  FINANCEIRO: [
    { id: "fila", label: "Fila do financeiro", to: "/fila" },
    { id: "pedidos", label: "Pedidos", to: "/pedidos" },
    { id: "clientes", label: "Clientes", to: "/clientes" },
    { id: "painel", label: "Painel do comercial", to: "/painel" },
  ],
  ADMINISTRADOR: [
    { id: "usuarios", label: "Usuários", to: "/usuarios" },
    { id: "carga", label: "Carga do histórico", to: "/carga" },
    { id: "sync", label: "Sincronização com o ERP", to: "/sync" },
  ],
};

export const ROLE_HOME_ROUTES: Record<UserRole, PortalRoutePath> = {
  VENDEDOR: ROLE_NAVIGATION_ITEMS.VENDEDOR[0].to,
  GERENTE: ROLE_NAVIGATION_ITEMS.GERENTE[0].to,
  FINANCEIRO: ROLE_NAVIGATION_ITEMS.FINANCEIRO[0].to,
  ADMINISTRADOR: ROLE_NAVIGATION_ITEMS.ADMINISTRADOR[0].to,
};

export const PORTAL_ROUTE_PERMISSIONS = {
  "/clientes": ["VENDEDOR", "GERENTE", "FINANCEIRO"],
  "/risco": ["VENDEDOR", "GERENTE"],
  "/importar": ["VENDEDOR", "GERENTE"],
  "/pedidos": ["VENDEDOR", "GERENTE", "FINANCEIRO"],
  "/painel": ["GERENTE", "FINANCEIRO"],
  "/contratos": ["GERENTE"],
  "/fila": ["FINANCEIRO"],
  "/usuarios": ["ADMINISTRADOR"],
  "/carga": ["ADMINISTRADOR"],
  "/sync": ["ADMINISTRADOR", "GERENTE"],
} as const satisfies Record<PortalRoutePath, readonly UserRole[]>;

const PORTAL_SUBROUTE_PARENT_MAP: Record<string, PortalRoutePath> = {
  "/cliente": "/clientes",
  "/novo": "/clientes",
  "/pedido": "/pedidos",
  "/revisao": "/importar",
  "/contrato": "/contratos",
};

export function getHomeRouteForRole(role: UserRole): PortalRoutePath {
  return ROLE_HOME_ROUTES[role];
}

export function getRoleNavigationItems(
  role: UserRole,
): readonly PortalNavigationItem[] {
  return ROLE_NAVIGATION_ITEMS[role];
}

export function isPortalNavItemActive(
  itemPath: string,
  currentPath: string,
): boolean {
  if (currentPath === itemPath || currentPath.startsWith(`${itemPath}/`)) {
    return true;
  }

  for (const [subroutePrefix, parentPath] of Object.entries(
    PORTAL_SUBROUTE_PARENT_MAP,
  )) {
    if (
      parentPath === itemPath &&
      (currentPath === subroutePrefix ||
        currentPath.startsWith(`${subroutePrefix}/`))
    ) {
      return true;
    }
  }

  return false;
}

export function hasRequiredRole(
  user: AuthenticatedUser | null | undefined,
  allowedRoles: readonly UserRole[],
): boolean {
  if (!user) {
    return false;
  }

  return allowedRoles.includes(user.papel);
}

export function getUserInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) {
    return "DL";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  const first = parts[0].charAt(0);
  const last = parts[parts.length - 1].charAt(0);
  return `${first}${last}`.toUpperCase();
}
