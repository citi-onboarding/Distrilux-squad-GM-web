export const USER_ROLES = [
  "VENDEDOR",
  "GERENTE",
  "FINANCEIRO",
  "ADMINISTRADOR",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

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

export const PORTAL_ROLE_LABELS: Record<UserRole, string> = {
  VENDEDOR: "Vendedor",
  GERENTE: "Gerente comercial",
  FINANCEIRO: "Financeiro",
  ADMINISTRADOR: "Administrador",
};

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  VENDEDOR: "/clientes",
  GERENTE: "/painel",
  FINANCEIRO: "/financeiro",
  ADMINISTRADOR: "/admin",
};

export const PORTAL_ROUTE_PERMISSIONS = {
  "/clientes": ["VENDEDOR", "GERENTE", "ADMINISTRADOR"],
  "/painel": ["GERENTE", "ADMINISTRADOR"],
  "/financeiro": ["FINANCEIRO", "ADMINISTRADOR"],
  "/admin": ["ADMINISTRADOR"],
} as const satisfies Record<string, readonly UserRole[]>;

export function getHomeRouteForRole(role: UserRole): string {
  return ROLE_HOME_ROUTES[role];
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
