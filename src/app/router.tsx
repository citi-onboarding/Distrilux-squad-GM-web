import { createBrowserRouter } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import { PORTAL_ROUTE_PERMISSIONS } from "@/features/auth/types/auth";

import {
  ProtectedRoleRoute,
  PublicOnlyLoginRoute,
  RootRedirectRoute,
} from "./route-guards";
import { AdminHomePage } from "./routes/admin-home-page";
import { CustomerProfilePrototypePage } from "./routes/customer-profile-prototype-page";
import { DesignSystemShowcasePage } from "./routes/design-system-showcase-page";
import { FinanceHomePage } from "./routes/finance-home-page";
import { LoginPage } from "./routes/login-page";
import { ManagerHomePage } from "./routes/manager-home-page";
import { NotFoundPage } from "./routes/not-found-page";
import { RouteErrorPage } from "./routes/route-error-page";
import { SellerHomePage } from "./routes/seller-home-page";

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
  {
    path: "/clientes",
    element: (
      <ProtectedRoleRoute allowedRoles={PORTAL_ROUTE_PERMISSIONS["/clientes"]}>
        {(user) => <SellerHomePage user={user} />}
      </ProtectedRoleRoute>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/painel",
    element: (
      <ProtectedRoleRoute allowedRoles={PORTAL_ROUTE_PERMISSIONS["/painel"]}>
        {(user) => <ManagerHomePage user={user} />}
      </ProtectedRoleRoute>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/financeiro",
    element: (
      <ProtectedRoleRoute
        allowedRoles={PORTAL_ROUTE_PERMISSIONS["/financeiro"]}
      >
        {(user) => <FinanceHomePage user={user} />}
      </ProtectedRoleRoute>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/admin",
    element: (
      <ProtectedRoleRoute allowedRoles={PORTAL_ROUTE_PERMISSIONS["/admin"]}>
        {(user) => <AdminHomePage user={user} />}
      </ProtectedRoleRoute>
    ),
    errorElement: <RouteErrorPage />,
  },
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
