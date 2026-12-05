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

const STRIP_TEXT =
  "Ambiente de teste · os dados são de avaliação e podem ser apagados.";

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
 * load, so each test gets fresh modules starting at `/`.
 */
async function renderAppBuiltWith(environment: string | undefined) {
  vi.stubEnv("VITE_APP_ENVIRONMENT", environment);
  vi.resetModules();
  window.history.replaceState(null, "", "/");
  const { AppProviders } = await import("./providers");

  render(<AppProviders />);
}

function expectBefore(first: HTMLElement, second: HTMLElement) {
  expect(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
}

describe("test environment strip in the application", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("shows the strip above the sign-in form when built for the test environment", async () => {
    mockSession(null);

    await renderAppBuiltWith("test");

    const heading = await screen.findByRole("heading", {
      level: 2,
      name: "Entrar",
    });
    const strip = screen.getByRole("note");

    expect(strip).toHaveTextContent(STRIP_TEXT);
    expectBefore(strip, heading);
  });

  it("shows the strip above the portal layout on a signed-in screen when built for the test environment", async () => {
    mockSession(TEST_USERS.VENDEDOR);

    await renderAppBuiltWith("test");

    const menu = await screen.findByRole("navigation", {
      name: "Menu principal",
    });
    const strip = screen.getByRole("note");

    expect(strip).toHaveTextContent(STRIP_TEXT);
    expectBefore(strip, menu);
  });

  it.each(["development", "production", undefined])(
    "shows no strip when built for %s",
    async (environment) => {
      mockSession(null);

      await renderAppBuiltWith(environment);

      expect(
        await screen.findByRole("heading", { level: 2, name: "Entrar" }),
      ).toBeInTheDocument();
      expect(screen.queryByText(STRIP_TEXT)).not.toBeInTheDocument();
    },
  );
});
