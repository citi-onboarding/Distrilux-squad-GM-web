import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import { server } from "@/shared/testing/msw/server";

import { emptyCustomersHandler } from "./testing/customer-fixtures";
import {
  API_BASE_URL,
  freshSyncStatusHandler,
  TEST_USERS,
} from "./testing/portal-fixtures";

function mockSession(user: AuthenticatedUser | null) {
  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      user
        ? HttpResponse.json({ user })
        : HttpResponse.json(
            {
              status: 401,
              title: "Unauthorized",
              detail: "Sessão ausente ou inválida.",
              message: "Sessão ausente ou inválida.",
            },
            { status: 401 },
          ),
    ),
    freshSyncStatusHandler(),
    // Signed-in sellers land on Clientes, which searches customers.
    emptyCustomersHandler(),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/runs`, () =>
      HttpResponse.json({ runs: [] }),
    ),
  );
}

/**
 * Loads the application as the build would: `env` reads `import.meta.env`
 * when its module loads, and the browser router is created once per module
 * load, so each test gets fresh modules starting at the sign-in (`/` is the
 * landing page since add-portal-landing-page).
 */
async function renderAppBuiltWith(environment: string | undefined) {
  vi.stubEnv("VITE_APP_ENVIRONMENT", environment);
  vi.resetModules();
  window.history.replaceState(null, "", "/entrar");
  const { AppProviders } = await import("./providers");

  render(<AppProviders />);
}

describe("no environment strip in the application", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // Visual v2 is the official version (João, 2026-12-11): even a build that
  // still sets the former test value shows no strip.
  it("shows no strip on the sign-in page, whatever the build sets", async () => {
    mockSession(null);

    await renderAppBuiltWith("test");

    expect(
      await screen.findByRole("heading", { level: 2, name: "Entrar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.queryByText(/Ambiente de teste/)).not.toBeInTheDocument();
  });

  it("shows no strip on a signed-in screen, whatever the build sets", async () => {
    mockSession(TEST_USERS.VENDEDOR);

    await renderAppBuiltWith("test");

    expect(
      await screen.findByRole("navigation", { name: "Menu principal" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Ambiente de teste/)).not.toBeInTheDocument();
  });
});
