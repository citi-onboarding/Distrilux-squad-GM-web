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
import { CustomerProfilePage } from "./routes/customer-profile-page";
import { CustomerProfilePrototypePage } from "./routes/customer-profile-prototype-page";
import { CustomerSearchPage } from "./routes/customer-search-page";
import { DraftOrderPage } from "./routes/draft-order-page";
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
          {(user) =>
            sectionId === "clientes" ? (
              <CustomerSearchPage user={user} />
            ) : (
              <PortalSectionPage sectionId={sectionId} user={user} />
            )
          }
        </ProtectedRoleRoute>
      ),
      errorElement: <RouteErrorPage />,
    };
  },
);

// Only sellers and managers build orders (S2-08); finance reaches /pedidos only.
const draftOrderRoute: RouteObject = {
  path: "/pedidos/novo",
  element: (
    <ProtectedRoleRoute allowedRoles={["VENDEDOR", "GERENTE"]}>
      {() => <DraftOrderPage />}
    </ProtectedRoleRoute>
  ),
  errorElement: <RouteErrorPage />,
};

const customerProfileRoute: RouteObject = {
  path: "/clientes/:code",
  element: (
    <ProtectedRoleRoute allowedRoles={PORTAL_ROUTE_PERMISSIONS["/clientes"]}>
      {() => <CustomerProfilePage />}
    </ProtectedRoleRoute>
  ),
  errorElement: <RouteErrorPage />,
};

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
  customerProfileRoute,
  draftOrderRoute,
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
