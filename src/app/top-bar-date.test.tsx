import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";
import { emptyCustomersHandler } from "./testing/customer-fixtures";
import {
  API_BASE_URL,
  freshSyncStatusHandler,
  TEST_USERS,
} from "./testing/portal-fixtures";

function renderSignedInSellerAt(path: string) {
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS.VENDEDOR }),
    ),
    freshSyncStatusHandler(),
    // Signed-in sellers land on Clientes, which searches customers.
    emptyCustomersHandler(),
  );

  const queryClient = createQueryClient();
  const apiClient = createApiClient({
    baseUrl: API_BASE_URL,
    credentials: "include",
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });

  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={apiClient}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
}

describe("today's date in the top bar", () => {
  beforeEach(() => {
    // Only the clock is fake; timers stay real for queries and user events.
    vi.useFakeTimers({ toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows today's Recife date on a signed-in screen", async () => {
    vi.setSystemTime(new Date("2026-12-05T17:00:00.000Z"));

    renderSignedInSellerAt("/clientes");

    expect(
      await screen.findByText("Sábado, 5 de dezembro de 2026"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Terça-feira, 1 de dezembro de 2026"),
    ).not.toBeInTheDocument();
  });

  it("shows the Recife date while it is already the next day in UTC", async () => {
    vi.setSystemTime(new Date("2026-12-06T01:30:00.000Z"));

    renderSignedInSellerAt("/clientes");

    expect(
      await screen.findByText("Sábado, 5 de dezembro de 2026"),
    ).toBeInTheDocument();
  });

  it("shows the new date on the next screen after midnight in Recife", async () => {
    vi.setSystemTime(new Date("2026-12-06T02:55:00.000Z"));
    const user = userEvent.setup();

    renderSignedInSellerAt("/clientes");
    await screen.findByText("Sábado, 5 de dezembro de 2026");

    vi.setSystemTime(new Date("2026-12-06T03:05:00.000Z"));
    const nav = screen.getByRole("navigation", { name: "Menu principal" });
    await user.click(within(nav).getByRole("link", { name: "Meus pedidos" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Meus pedidos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Domingo, 6 de dezembro de 2026"),
    ).toBeInTheDocument();
  });
});
