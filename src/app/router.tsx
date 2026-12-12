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
import { CommercialPanelPage } from "./routes/commercial-panel-page";
import { ContractCheckPage } from "./routes/contract-check-page";
import { CustomerProfilePage } from "./routes/customer-profile-page";
import { CustomerRiskPage } from "./routes/customer-risk-page";
import { CustomerProfilePrototypePage } from "./routes/customer-profile-prototype-page";
import { CustomerSearchPage } from "./routes/customer-search-page";
import { DraftOrderPage } from "./routes/draft-order-page";
import { DesignSystemShowcasePage } from "./routes/design-system-showcase-page";
import { DocumentTriagePage } from "./routes/document-triage-page";
import { HistoricalLoadPage } from "./routes/historical-load-page";
import { LoginPage } from "./routes/login-page";
import { OrderListPage } from "./routes/order-list-page";
import { NotFoundPage } from "./routes/not-found-page";
import { OrderDetailPage } from "./routes/order-detail-page";
import { FinanceQueuePage } from "./routes/finance-queue-page";
import { PortalSectionPage } from "./routes/portal-section-page";
import { RouteErrorPage } from "./routes/route-error-page";
import { SupplyContractsPage } from "./routes/supply-contracts-page";
import { TriageResultPage } from "./routes/triage-result-page";
import { UsersPage } from "./routes/users-page";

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
            ) : sectionId === "pedidos" ? (
              <OrderListPage user={user} />
            ) : sectionId === "painel" ? (
              <CommercialPanelPage />
            ) : sectionId === "risco" ? (
              <CustomerRiskPage user={user} />
            ) : sectionId === "importar" ? (
              <DocumentTriagePage user={user} />
            ) : sectionId === "contratos" ? (
              <SupplyContractsPage />
            ) : sectionId === "fila" ? (
              <FinanceQueuePage />
            ) : sectionId === "usuarios" ? (
              <UsersPage currentUserId={user.id} />
            ) : sectionId === "carga" ? (
              <HistoricalLoadPage />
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

// Sellers, managers, and finance read an order; the API checks the portfolio.
const orderDetailRoute: RouteObject = {
  path: "/pedidos/:id",
  element: (
    <ProtectedRoleRoute allowedRoles={PORTAL_ROUTE_PERMISSIONS["/pedidos"]}>
      {(user) => <OrderDetailPage user={user} />}
    </ProtectedRoleRoute>
  ),
  errorElement: <RouteErrorPage />,
};

// The manager checks a contract's proposed registration (S3-08).
const contractCheckRoute: RouteObject = {
  path: "/contratos/conferir/:id",
  element: (
    <ProtectedRoleRoute allowedRoles={PORTAL_ROUTE_PERMISSIONS["/contratos"]}>
      {() => <ContractCheckPage />}
    </ProtectedRoleRoute>
  ),
  errorElement: <RouteErrorPage />,
};

// A triage result, for those who send documents (S3-09); the API checks the sender.
const triageResultRoute: RouteObject = {
  path: "/importar/:id",
  element: (
    <ProtectedRoleRoute allowedRoles={PORTAL_ROUTE_PERMISSIONS["/importar"]}>
      {(user) => <TriageResultPage user={user} />}
    </ProtectedRoleRoute>
  ),
  errorElement: <RouteErrorPage />,
};

const customerProfileRoute: RouteObject = {
  path: "/clientes/:code",
  element: (
    <ProtectedRoleRoute allowedRoles={PORTAL_ROUTE_PERMISSIONS["/clientes"]}>
      {(user) => <CustomerProfilePage user={user} />}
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
  triageResultRoute,
  contractCheckRoute,
  draftOrderRoute,
  orderDetailRoute,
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
