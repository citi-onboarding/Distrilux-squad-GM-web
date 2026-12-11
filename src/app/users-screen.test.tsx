import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import type { AuthenticatedUser } from "@/features/auth/types/auth";
import type { ManagedUser } from "@/features/users/types/user";
import { createApiClient } from "@/shared/lib/api/create-client";
import { createQueryClient } from "@/shared/lib/query/create-query-client";
import { server } from "@/shared/testing/msw/server";

import { ApiClientProvider } from "./api-client-provider";
import { routes } from "./router";
import {
  API_BASE_URL,
  FRESH_SYNC_STATUS,
  TEST_USERS,
} from "./testing/portal-fixtures";

function initialUsers(): ManagedUser[] {
  return [
    {
      id: TEST_USERS.GERENTE.id,
      nome: "Fernanda Cavalcanti",
      email: "fernanda.cavalcanti@distrilux.dev",
      papel: "GERENTE",
      vendedorErp: null,
      ativo: true,
      mustChangePassword: false,
      twoFactorEnabled: true,
      createdAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: TEST_USERS.ADMINISTRADOR.id,
      nome: "Lucas Moura",
      email: "lucas.moura@distrilux.dev",
      papel: "ADMINISTRADOR",
      vendedorErp: null,
      ativo: true,
      mustChangePassword: false,
      twoFactorEnabled: true,
      createdAt: "2026-12-01T09:00:00.000Z",
    },
    {
      id: TEST_USERS.VENDEDOR.id,
      nome: "Patrícia Lins",
      email: "patricia.lins@distrilux.dev",
      papel: "VENDEDOR",
      vendedorErp: "Patrícia Lins",
      ativo: true,
      mustChangePassword: false,
      twoFactorEnabled: false,
      createdAt: "2026-12-01T11:00:00.000Z",
    },
  ];
}

function renderUsersPage(role: AuthenticatedUser["papel"] = "ADMINISTRADOR") {
  const queryClient = createQueryClient();
  const apiClient = createApiClient({
    baseUrl: API_BASE_URL,
    credentials: "include",
  });
  const router = createMemoryRouter(routes, { initialEntries: ["/usuarios"] });

  server.use(
    http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
      HttpResponse.json({ user: TEST_USERS[role] }),
    ),
    http.get(`${API_BASE_URL}/api/v1/erp-sync/status`, () =>
      HttpResponse.json(FRESH_SYNC_STATUS),
    ),
  );

  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={apiClient}>
        <RouterProvider router={router} />
      </ApiClientProvider>
    </QueryClientProvider>,
  );

  return { router };
}

describe("Usuários administrator screen (/usuarios)", () => {
  it("lists users safely, guards the signed-in administrator row, and shows no Sprint 3 placeholder", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/users`, () =>
        HttpResponse.json({
          users: initialUsers(),
          erpSellers: ["Carla Menezes", "Patrícia Lins"],
        }),
      ),
    );

    renderUsersPage("ADMINISTRADOR");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Usuários" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("3 usuários cadastrados"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Chega na Sprint 3")).not.toBeInTheDocument();
    expect(
      screen.getByText("fernanda.cavalcanti@distrilux.dev"),
    ).toBeInTheDocument();

    // Own admin account cannot be demoted or deactivated directly.
    expect(
      screen.getByRole("button", { name: "Alterar papel de Lucas Moura" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Desativar Lucas Moura" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Alterar papel de Patrícia Lins" }),
    ).toBeEnabled();
  });

  it.each(["VENDEDOR", "GERENTE", "FINANCEIRO"] as const)(
    "blocks %s from /usuarios without requesting /api/v1/users",
    async (role) => {
      const requested = vi.fn();
      server.use(
        http.get(`${API_BASE_URL}/api/v1/users`, () => {
          requested();
          return HttpResponse.json({ users: [], erpSellers: [] });
        }),
      );

      renderUsersPage(role);

      expect(
        await screen.findByText("Você não tem acesso a esta página"),
      ).toBeInTheDocument();
      expect(requested).not.toHaveBeenCalled();
    },
  );

  it("creates a salesperson with conditional Vendedor do ERP, reveals and copies the initial password once, and handles conflicts", async () => {
    const user = userEvent.setup();
    const users = initialUsers();
    let createCalls = 0;
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    server.use(
      http.get(`${API_BASE_URL}/api/v1/users`, () =>
        HttpResponse.json({
          users,
          erpSellers: ["Carla Menezes", "Patrícia Lins"],
        }),
      ),
      http.post(`${API_BASE_URL}/api/v1/users`, async ({ request }) => {
        createCalls += 1;
        const body = (await request.json()) as {
          nome: string;
          email: string;
          papel: ManagedUser["papel"];
          vendedorErp: string | null;
        };
        if (body.email === "duplicado@distrilux.dev") {
          return HttpResponse.json(
            {
              type: "https://distrilux.dev/problems/email-already-in-use",
              title: "Conflict",
              status: 409,
              detail: "duplicate",
            },
            { status: 409 },
          );
        }
        const created: ManagedUser = {
          id: "00000000-0000-4000-9000-000000000111",
          nome: body.nome,
          email: body.email,
          papel: body.papel,
          vendedorErp: body.vendedorErp,
          ativo: true,
          mustChangePassword: true,
          twoFactorEnabled: false,
          createdAt: "2026-12-11T15:00:00.000Z",
        };
        users.unshift(created);
        return HttpResponse.json(
          { user: created, initialPassword: "TempPassword#Once99" },
          { status: 201 },
        );
      }),
    );

    renderUsersPage("ADMINISTRADOR");
    await screen.findByText("3 usuários cadastrados");

    await user.click(screen.getByRole("button", { name: "Cadastrar usuário" }));
    const dialog = screen.getByRole("dialog", { name: "Cadastrar usuário" });

    // Missing Vendedor do ERP blocks submit client-side.
    await user.type(within(dialog).getByLabelText(/^Nome/), "Carla Menezes");
    await user.type(
      within(dialog).getByLabelText(/^E-mail/),
      "duplicado@distrilux.dev",
    );
    await user.click(within(dialog).getByRole("button", { name: "Cadastrar" }));
    expect(
      within(dialog).getByText("Informe o nome do vendedor no ERP."),
    ).toBeInTheDocument();
    expect(createCalls).toBe(0);

    // Non-seller hides Vendedor do ERP; switching back shows it again.
    await user.selectOptions(
      within(dialog).getByLabelText(/^Papel/),
      "GERENTE",
    );
    expect(
      within(dialog).queryByLabelText(/^Vendedor do ERP/),
    ).not.toBeInTheDocument();
    await user.selectOptions(
      within(dialog).getByLabelText(/^Papel/),
      "VENDEDOR",
    );
    await user.type(
      within(dialog).getByLabelText(/^Vendedor do ERP/),
      "Carla Menezes",
    );

    // Duplicate email displays controlled conflict message.
    await user.click(within(dialog).getByRole("button", { name: "Cadastrar" }));
    expect(
      await within(dialog).findByText(
        "Já existe um usuário cadastrado com este e-mail.",
      ),
    ).toBeInTheDocument();

    const emailInput = within(dialog).getByLabelText(/^E-mail/);
    await user.clear(emailInput);
    await user.type(emailInput, "carla.menezes@distrilux.dev");
    await user.click(within(dialog).getByRole("button", { name: "Cadastrar" }));

    const passwordDisplay = await screen.findByTestId(
      "generated-initial-password",
    );
    expect(passwordDisplay).toHaveTextContent("TempPassword#Once99");
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);

    await user.click(screen.getByRole("button", { name: "Copiar senha" }));
    expect(writeText).toHaveBeenCalledWith("TempPassword#Once99");
    expect(
      await screen.findByText("Senha inicial copiada."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Concluir" }));
    expect(screen.queryByText("TempPassword#Once99")).not.toBeInTheDocument();
    expect(
      await screen.findByText("4 usuários cadastrados"),
    ).toBeInTheDocument();

    // Reopening the modal starts with a blank form and never displays the previous password.
    await user.click(screen.getByRole("button", { name: "Cadastrar usuário" }));
    expect(screen.queryByText("TempPassword#Once99")).not.toBeInTheDocument();
  });

  it("changes a user's role, deactivates with confirmation, reactivates, and resets 2FA", async () => {
    const user = userEvent.setup();
    let users = initialUsers();

    server.use(
      http.get(`${API_BASE_URL}/api/v1/users`, () =>
        HttpResponse.json({
          users,
          erpSellers: ["Marcos Viana", "Patrícia Lins"],
        }),
      ),
      http.patch(
        `${API_BASE_URL}/api/v1/users/:id`,
        async ({ params, request }) => {
          const body = (await request.json()) as {
            papel?: ManagedUser["papel"];
            vendedorErp?: string | null;
            ativo?: boolean;
          };
          let updated: ManagedUser | undefined;
          users = users.map((entry) => {
            if (entry.id !== params.id) return entry;
            updated = {
              ...entry,
              papel: body.papel ?? entry.papel,
              vendedorErp:
                body.vendedorErp !== undefined
                  ? body.vendedorErp
                  : entry.vendedorErp,
              ativo: body.ativo ?? entry.ativo,
            };
            return updated;
          });
          return HttpResponse.json({
            user: updated,
            revokedSessions: body.ativo === false ? 2 : 0,
          });
        },
      ),
      http.post(`${API_BASE_URL}/api/v1/users/:id/2fa/reset`, ({ params }) => {
        let updated: ManagedUser | undefined;
        users = users.map((entry) => {
          if (entry.id !== params.id) return entry;
          updated = { ...entry, twoFactorEnabled: false };
          return updated;
        });
        return HttpResponse.json({
          user: updated,
          revokedSessions: 1,
          deletedRecoveryCodes: 10,
          endedChallenges: 0,
        });
      }),
    );

    renderUsersPage("ADMINISTRADOR");
    await screen.findByText("Fernanda Cavalcanti");

    // Edit role: GERENTE -> VENDEDOR with ERP seller.
    await user.click(
      screen.getByRole("button", {
        name: "Alterar papel de Fernanda Cavalcanti",
      }),
    );
    const editDialog = screen.getByRole("dialog", { name: "Alterar papel" });
    await user.selectOptions(
      within(editDialog).getByLabelText(/^Papel/),
      "VENDEDOR",
    );
    await user.type(
      within(editDialog).getByLabelText(/^Vendedor do ERP/),
      "Marcos Viana",
    );
    await user.click(
      within(editDialog).getByRole("button", { name: "Salvar alterações" }),
    );
    expect(
      await screen.findByText(
        "Papel de Fernanda Cavalcanti atualizado para Vendedor.",
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText("Marcos Viana")).toBeInTheDocument();

    // Reset 2FA with confirmation dialog.
    await user.click(
      screen.getByRole("button", { name: "Zerar 2FA de Fernanda Cavalcanti" }),
    );
    const resetDialog = screen.getByRole("dialog", { name: "Zerar 2FA" });
    await user.click(
      within(resetDialog).getByRole("button", {
        name: "Confirmar reset de 2FA",
      }),
    );
    expect(
      await screen.findByText(
        /2FA de Fernanda Cavalcanti zerado\. No próximo login será obrigatório cadastrar o app autenticador de novo\. 1 sessão aberta foi encerrada\./,
      ),
    ).toBeInTheDocument();

    // Deactivate with confirmation dialog.
    await user.click(
      screen.getByRole("button", { name: "Desativar Fernanda Cavalcanti" }),
    );
    const deactivateDialog = screen.getByRole("dialog", {
      name: "Desativar usuário",
    });
    await user.click(
      within(deactivateDialog).getByRole("button", {
        name: "Confirmar desativação",
      }),
    );
    expect(
      await screen.findByText(
        "Acesso de Fernanda Cavalcanti desativado. 2 sessões abertas foram encerradas.",
      ),
    ).toBeInTheDocument();

    // Reactivate directly from the inactive row.
    await user.click(
      await screen.findByRole("button", {
        name: "Reativar Fernanda Cavalcanti",
      }),
    );
    expect(
      await screen.findByText("Acesso de Fernanda Cavalcanti reativado."),
    ).toBeInTheDocument();
  });

  it("shows a retryable error state when loading users fails", async () => {
    const user = userEvent.setup();
    let attempt = 0;
    server.use(
      http.get(`${API_BASE_URL}/api/v1/users`, () => {
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json({ status: 500 }, { status: 500 });
        }
        return HttpResponse.json({ users: initialUsers(), erpSellers: [] });
      }),
    );

    renderUsersPage("ADMINISTRADOR");

    expect(
      await screen.findByText("Não foi possível carregar a lista de usuários."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    await waitFor(() =>
      expect(screen.getByText("3 usuários cadastrados")).toBeInTheDocument(),
    );
  });
});
