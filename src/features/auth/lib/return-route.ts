import {
  getHomeRouteForRole,
  PORTAL_ROUTE_PERMISSIONS,
  type PortalRoutePath,
  type UserRole,
} from "../types/auth";

/** Query parameter of `/entrar` that carries the requested portal screen. */
export const RETURN_ROUTE_PARAM = "voltar";

const SIGN_IN_PATH = "/entrar";
// A placeholder origin: a value that resolves elsewhere is not a portal path.
const PORTAL_ORIGIN = "https://portal.invalid";
const PORTAL_SECTIONS = new Map(
  Object.entries(PORTAL_ROUTE_PERMISSIONS) as [
    PortalRoutePath,
    readonly UserRole[],
  ][],
);

type ReturnRoute = { route: string; section: PortalRoutePath };

function parseReturnRoute(
  value: string | null | undefined,
): ReturnRoute | null {
  // Only a path of this site: no scheme, no `//host`, no backslash tricks.
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(value, PORTAL_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== PORTAL_ORIGIN) return null;

  const section = `/${url.pathname.split("/")[1] ?? ""}` as PortalRoutePath;
  if (!PORTAL_SECTIONS.has(section)) return null;

  return { route: `${url.pathname}${url.search}`, section };
}

/** The requested portal screen (path and query), or null when it is not one. */
export function readReturnRoute(
  value: string | null | undefined,
): string | null {
  return parseReturnRoute(value)?.route ?? null;
}

/** Where a user of this role goes after signing in. */
export function resolveSignInDestination(
  role: UserRole,
  value: string | null | undefined,
): string {
  const requested = parseReturnRoute(value);
  if (requested && PORTAL_SECTIONS.get(requested.section)?.includes(role)) {
    return requested.route;
  }
  return getHomeRouteForRole(role);
}

/** `/entrar`, keeping the current portal screen to return to it. */
export function buildSignInPath(location: {
  pathname: string;
  search: string;
}): string {
  const route = readReturnRoute(`${location.pathname}${location.search}`);
  if (!route) return SIGN_IN_PATH;
  const query = new URLSearchParams({ [RETURN_ROUTE_PARAM]: route });
  return `${SIGN_IN_PATH}?${query.toString()}`;
}
