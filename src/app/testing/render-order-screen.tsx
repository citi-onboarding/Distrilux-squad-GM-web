import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

import type { UserRole } from "@/features/auth/types/auth";
import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiClientProvider } from "../api-client-provider";
import { routes } from "../router";
import { ACTIVE_PROFILE } from "./customer-fixtures";
import {
  createFakeOrdersApi,
  type FakeOrdersApiOptions,
} from "./order-fixtures";
import {
  API_BASE_URL,
  freshSyncStatusHandler,
  TEST_USERS,
} from "./portal-fixtures";

export const ORDER_PATH = "/pedidos/novo?cliente=C0004";

/** The order screen with the whole router, signed in as `role`, on a fake pta-api. */
export function renderOrderScreen(
  role: UserRole = "VENDEDOR",
  path = ORDER_PATH,
  options: FakeOrdersApiOptions = {},
) {
  const api = createFakeOrdersApi(options);
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    freshSyncStatusHandler(),
    http.get(`${API_BASE_URL}/api/v1/customers/:code`, () =>
      HttpResponse.json({ ...ACTIVE_PROFILE, code: "C0004" }),
    ),
    ...api.handlers,
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ApiClientProvider
        client={createApiClient({
          baseUrl: API_BASE_URL,
          credentials: "include",
        })}
      >
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
  return { api, router };
}
