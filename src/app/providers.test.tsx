import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { server } from "@/shared/testing/msw/server";

import { createAppApiClient } from "./api-client";
import { AppProviders } from "./providers";

describe("AppProviders", () => {
  it("composes routing, server-state, and auth providers and renders the landing page when unauthenticated", async () => {
    server.use(
      http.get("http://localhost:3001/api/v1/auth/me", () =>
        HttpResponse.json(
          {
            status: 401,
            title: "Unauthorized",
            detail: "Sessão ausente ou inválida.",
            message: "Sessão ausente ou inválida.",
          },
          { status: 401 },
        ),
      ),
    );

    render(<AppProviders />);

    // `/` shows the landing page to a signed-out visitor
    // (add-portal-landing-page), with the way to the Entrar screen.
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Pedidos, crédito e carteira no mesmo lugar.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "Entrar no portal" })[0],
    ).toHaveAttribute("href", "/entrar");
  });

  it("configures the browser API client with credentials: 'include' for HttpOnly session cookies", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const client = createAppApiClient({ fetch: fetchMock });
    await client.request("/api/v1/auth/me", {
      schema: z.object({ ok: z.boolean() }),
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(URL),
      expect.objectContaining({ credentials: "include" }),
    );
  });
});
