import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";
import { API_BASE_URL } from "./testing/portal-fixtures";

function renderLogin() {
  const queryClient = createQueryClient();
  const apiClient = createApiClient({
    baseUrl: API_BASE_URL,
    credentials: "include",
  });
  const router = createMemoryRouter(routes, { initialEntries: ["/entrar"] });

  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ status: 401 }, { status: 401 }),
    ),
  );

  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={apiClient}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );
}

describe("first-access initial password change on /entrar", () => {
  it("validates password length and confirmation, shows password-unchanged alert, and advances to 2FA enrollment", async () => {
    const user = userEvent.setup();
    let changeRequests = 0;

    server.use(
      http.post(`${API_BASE_URL}/api/v1/auth/login`, () =>
        HttpResponse.json({
          challenge: "change-challenge-1",
          expiresAt: "2026-12-11T15:05:00.000Z",
          next: "change-password",
        }),
      ),
      http.post(
        `${API_BASE_URL}/api/v1/auth/password/change`,
        async ({ request }) => {
          changeRequests += 1;
          const body = (await request.json()) as {
            challenge: string;
            newPassword: string;
          };
          if (body.newPassword === "Initial#2026") {
            return HttpResponse.json(
              {
                type: "https://distrilux.dev/problems/password-unchanged",
                title: "Conflict",
                status: 409,
                detail: "same",
              },
              { status: 409 },
            );
          }
          return HttpResponse.json({
            challenge: "enroll-challenge-2",
            expiresAt: "2026-12-11T15:10:00.000Z",
            next: "enroll",
          });
        },
      ),
      http.post(`${API_BASE_URL}/api/v1/auth/2fa/setup`, () =>
        HttpResponse.json({
          otpauthUri:
            "otpauth://totp/DistriLux:carla@distrilux.dev?secret=OBQXI4TJMNUWCLLUMVZXILLTMVRXEZLU&issuer=DistriLux",
          secret: "OBQXI4TJMNUWCLLUMVZXILLTMVRXEZLU",
        }),
      ),
    );

    renderLogin();

    await user.type(
      await screen.findByLabelText(/^E-mail/),
      "carla@distrilux.dev",
    );
    await user.type(screen.getByLabelText(/^Senha/), "Initial#2026");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(
      await screen.findByRole("heading", { name: "Crie sua nova senha" }),
    ).toBeInTheDocument();

    // Short & mismatched passwords rejected client-side.
    await user.type(screen.getByLabelText(/^Nova senha/), "12345");
    await user.type(screen.getByLabelText(/^Confirmar nova senha/), "54321");
    await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    expect(
      screen.getByText("A nova senha deve ter pelo menos 8 caracteres."),
    ).toBeInTheDocument();
    expect(screen.getByText("As senhas não conferem.")).toBeInTheDocument();
    expect(changeRequests).toBe(0);

    // Reusing initial password shows inline error.
    await user.clear(screen.getByLabelText(/^Nova senha/));
    await user.clear(screen.getByLabelText(/^Confirmar nova senha/));
    await user.type(screen.getByLabelText(/^Nova senha/), "Initial#2026");
    await user.type(
      screen.getByLabelText(/^Confirmar nova senha/),
      "Initial#2026",
    );
    await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    expect(
      await screen.findByText(
        "A nova senha deve ser diferente da senha inicial.",
      ),
    ).toBeInTheDocument();

    // New password succeeds and moves directly into 2FA enrollment.
    await user.clear(screen.getByLabelText(/^Nova senha/));
    await user.clear(screen.getByLabelText(/^Confirmar nova senha/));
    await user.type(
      screen.getByLabelText(/^Nova senha/),
      "NovaSenhaForte#2026",
    );
    await user.type(
      screen.getByLabelText(/^Confirmar nova senha/),
      "NovaSenhaForte#2026",
    );
    await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));

    expect(
      await screen.findByRole("heading", {
        name: "Cadastre o app autenticador",
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("OBQX I4TJ MNUW CLLU MVZX ILLT MVRX EZLU"),
    ).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("returns to the login screen when the password-change challenge expires", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/api/v1/auth/login`, () =>
        HttpResponse.json({
          challenge: "expired-challenge",
          expiresAt: "2026-12-11T15:05:00.000Z",
          next: "change-password",
        }),
      ),
      http.post(`${API_BASE_URL}/api/v1/auth/password/change`, () =>
        HttpResponse.json(
          {
            type: "https://distrilux.dev/problems/sign-in-challenge-ended",
            title: "Unauthorized",
            status: 401,
            detail: "expired",
          },
          { status: 401 },
        ),
      ),
    );

    renderLogin();
    await user.type(
      await screen.findByLabelText(/^E-mail/),
      "carla@distrilux.dev",
    );
    await user.type(screen.getByLabelText(/^Senha/), "Initial#2026");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    await screen.findByRole("heading", { name: "Crie sua nova senha" });
    await user.type(
      screen.getByLabelText(/^Nova senha/),
      "NovaSenhaForte#2026",
    );
    await user.type(
      screen.getByLabelText(/^Confirmar nova senha/),
      "NovaSenhaForte#2026",
    );
    await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));

    expect(
      await screen.findByText(
        "Sua verificação expirou. Entre com a senha de novo.",
      ),
    ).toBeInTheDocument();
  });
});
