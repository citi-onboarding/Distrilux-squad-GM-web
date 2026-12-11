import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { http, HttpResponse, type RequestHandler } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

import type { UserRole } from "@/features/auth/types/auth";
import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiClientProvider } from "../api-client-provider";
import { routes } from "../router";
import { API_BASE_URL, FRESH_SYNC_STATUS, TEST_USERS } from "./portal-fixtures";
import { emptyTriageListHandler, pdfContentHandler } from "./triage-fixtures";

/**
 * A triage screen of a signed-in user; the handlers of the test come first,
 * so they replace the defaults (empty list, a PDF).
 */
export function renderTriageScreen({
  role = "VENDEDOR",
  path,
  handlers = [],
}: {
  role?: UserRole;
  path: string;
  handlers?: RequestHandler[];
}) {
  server.use(
    ...handlers,
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json(FRESH_SYNC_STATUS),
    ),
    emptyTriageListHandler(),
    pdfContentHandler(),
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
  return { router };
}
