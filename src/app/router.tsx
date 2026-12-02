import { createBrowserRouter } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import {
  PORTAL_ROUTE_PERMISSIONS,
  type PortalSectionId,
} from "@/features/auth/types/auth";

import {
  ProtectedRoleRoute,
  PublicOnlyLoginRoute,
  RootRedirectRoute,
} from "./route-guards";
import { CustomerProfilePrototypePage } from "./routes/customer-profile-prototype-page";
import { DesignSystemShowcasePage } from "./routes/design-system-showcase-page";
import { LoginPage } from "./routes/login-page";
import { NotFoundPage } from "./routes/not-found-page";
import { PortalSectionPage } from "./routes/portal-section-page";
import { RouteErrorPage } from "./routes/route-error-page";

const PORTAL_SECTION_IDS: readonly PortalSectionId[] = [
  "clientes",
  "risco",
  "importar",
  "pedidos",
  "painel",
  "contratos",
  "fila",
  "usuarios",
  "carga",
  "sync",
];

const protectedPortalRoutes: RouteObject[] = PORTAL_SECTION_IDS.map(
  (sectionId) => {
    const path = `/${sectionId}` as const;

    return {
      path,
      element: (
        <ProtectedRoleRoute allowedRoles={PORTAL_ROUTE_PERMISSIONS[path]}>
          {(user) => <PortalSectionPage sectionId={sectionId} user={user} />}
        </ProtectedRoleRoute>
      ),
      errorElement: <RouteErrorPage />,
    };
  },
);

export const routes: RouteObject[] = [
  {
    path: "/",
    element: <RootRedirectRoute />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/entrar",
    element: (
      <PublicOnlyLoginRoute>
        <LoginPage />
      </PublicOnlyLoginRoute>
    ),
    errorElement: <RouteErrorPage />,
  },
  ...protectedPortalRoutes,
  {
    path: "/prototype/customer-profile",
    element: <CustomerProfilePrototypePage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/prototype/design-system",
    element: <DesignSystemShowcasePage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
];

export const router = createBrowserRouter(routes);
