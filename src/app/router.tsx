import { createBrowserRouter } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import { CustomerProfilePrototypePage } from "./routes/customer-profile-prototype-page";
import { DesignSystemShowcasePage } from "./routes/design-system-showcase-page";
import { HomePage } from "./routes/home-page";
import { NotFoundPage } from "./routes/not-found-page";
import { RouteErrorPage } from "./routes/route-error-page";

export const routes: RouteObject[] = [
  {
    path: "/",
    element: <HomePage />,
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
