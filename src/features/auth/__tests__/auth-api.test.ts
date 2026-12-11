import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError, ApiError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import {
  fetchCurrentUser,
  loginWithCredentials,
  logoutSession,
} from "../api/auth-api";
import {
  getHomeRouteForRole,
  getRoleNavigationItems,
  getUserInitials,
  hasRequiredRole,
  isPortalNavItemActive,
  PORTAL_ROLE_LABELS,
  PORTAL_ROUTE_PERMISSIONS,
} from "../types/auth";

const API_BASE_URL = "http://localhost:3001";

const SAMPLE_SALESPERSON = {
  id: "00000000-0000-4000-8000-000000000010",
  nome: "Patrícia Lins",
  email: "patricia.lins@distrilux.dev",
  papel: "VENDEDOR" as const,
  vendedorErp: "Patrícia Lins",
};

describe("auth API client and role helpers", () => {
  it("fetches and validates the authenticated user from GET /api/v1/auth/me", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
        HttpResponse.json({ user: SAMPLE_SALESPERSON }),
      ),
    );

    const client = createApiClient({
      baseUrl: API_BASE_URL,
      credentials: "include",
    });

    await expect(fetchCurrentUser(client)).resolves.toEqual(SAMPLE_SALESPERSON);
  });

  it("returns null from fetchCurrentUser when GET /api/v1/auth/me responds with 401", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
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

    const client = createApiClient({
      baseUrl: API_BASE_URL,
      credentials: "include",
    });

    await expect(fetchCurrentUser(client)).resolves.toBeNull();
  });

  it("throws ApiContractError when /api/v1/auth/me returns an invalid user payload", async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/v1/auth/me`, () =>
        HttpResponse.json({
          user: {
            id: "not-a-uuid",
            nome: "",
            papel: "DESCONHECIDO",
          },
        }),
      ),
    );

    const client = createApiClient({
      baseUrl: API_BASE_URL,
      credentials: "include",
    });

    await expect(fetchCurrentUser(client)).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("submits credentials to POST /api/v1/auth/login, answers the sign-in challenge, and surfaces 401 error message", async () => {
    let receivedBody: unknown;

    server.use(
      http.post(`${API_BASE_URL}/api/v1/auth/login`, async ({ request }) => {
        receivedBody = await request.json();
        return HttpResponse.json({
          challenge: "challenge-token",
          expiresAt: "2026-12-09T13:05:00.000Z",
          next: "verify",
        });
      }),
    );

    const client = createApiClient({
      baseUrl: API_BASE_URL,
      credentials: "include",
    });

    const challenge = await loginWithCredentials(client, {
      email: "patricia.lins@distrilux.dev",
      password: "DistriluxDev#2026",
    });

    expect(receivedBody).toEqual({
      email: "patricia.lins@distrilux.dev",
      password: "DistriluxDev#2026",
    });
    expect(challenge).toEqual({
      challenge: "challenge-token",
      expiresAt: "2026-12-09T13:05:00.000Z",
      next: "verify",
    });

    server.use(
      http.post(`${API_BASE_URL}/api/v1/auth/login`, () =>
        HttpResponse.json(
          {
            status: 401,
            title: "Unauthorized",
            detail: "E-mail ou senha incorretos",
            message: "E-mail ou senha incorretos",
          },
          { status: 401 },
        ),
      ),
    );

    await expect(
      loginWithCredentials(client, {
        email: "patricia.lins@distrilux.dev",
        password: "wrong",
      }),
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      message: "E-mail ou senha incorretos",
    } satisfies Partial<ApiError>);
  });

  it("revokes the session via POST /api/v1/auth/logout on 204 No Content", async () => {
    let logoutCalled = false;

    server.use(
      http.post(`${API_BASE_URL}/api/v1/auth/logout`, () => {
        logoutCalled = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    const client = createApiClient({
      baseUrl: API_BASE_URL,
      credentials: "include",
    });

    await expect(logoutSession(client)).resolves.toBeUndefined();
    expect(logoutCalled).toBe(true);
  });

  it("maps roles to prototype home routes, labels, permissions, and initials", () => {
    expect(getHomeRouteForRole("VENDEDOR")).toBe("/clientes");
    expect(getHomeRouteForRole("GERENTE")).toBe("/painel");
    expect(getHomeRouteForRole("FINANCEIRO")).toBe("/fila");
    expect(getHomeRouteForRole("ADMINISTRADOR")).toBe("/usuarios");

    expect(PORTAL_ROLE_LABELS.VENDEDOR).toBe("Vendedor");
    expect(PORTAL_ROLE_LABELS.GERENTE).toBe("Gerente comercial");
    expect(PORTAL_ROLE_LABELS.FINANCEIRO).toBe("Financeiro");
    expect(PORTAL_ROLE_LABELS.ADMINISTRADOR).toBe("Administrador (TI)");

    expect(hasRequiredRole(SAMPLE_SALESPERSON, ["VENDEDOR", "GERENTE"])).toBe(
      true,
    );
    expect(hasRequiredRole(SAMPLE_SALESPERSON, ["GERENTE"])).toBe(false);
    expect(hasRequiredRole(null, ["VENDEDOR"])).toBe(false);

    expect(getUserInitials("Patrícia Lins")).toBe("PL");
    expect(getUserInitials("  Rodrigo Albuquerque Silva ")).toBe("RS");
    expect(getUserInitials("Admin")).toBe("AD");
  });

  it("matches the DistriLux prototype navigation menu, route permissions, and active subroutes for every role", () => {
    expect(
      getRoleNavigationItems("VENDEDOR").map(({ label, to }) => [to, label]),
    ).toEqual([
      ["/clientes", "Clientes"],
      ["/risco", "Clientes em risco"],
      ["/importar", "Triagem de documentos"],
      ["/pedidos", "Meus pedidos"],
    ]);

    expect(
      getRoleNavigationItems("GERENTE").map(({ label, to }) => [to, label]),
    ).toEqual([
      ["/painel", "Painel do comercial"],
      ["/risco", "Clientes em risco"],
      ["/contratos", "Contratos e avisos"],
      ["/clientes", "Clientes"],
      ["/importar", "Triagem de documentos"],
      ["/pedidos", "Pedidos"],
      ["/sync", "Sincronização com o ERP"],
    ]);

    expect(
      getRoleNavigationItems("FINANCEIRO").map(({ label, to }) => [to, label]),
    ).toEqual([
      ["/fila", "Fila do financeiro"],
      ["/pedidos", "Pedidos"],
      ["/clientes", "Clientes"],
      ["/painel", "Painel do comercial"],
    ]);

    expect(
      getRoleNavigationItems("ADMINISTRADOR").map(({ label, to }) => [
        to,
        label,
      ]),
    ).toEqual([
      ["/usuarios", "Usuários"],
      ["/carga", "Carga do histórico"],
      ["/sync", "Sincronização com o ERP"],
    ]);

    expect(PORTAL_ROUTE_PERMISSIONS["/fila"]).toEqual(["FINANCEIRO"]);
    expect(PORTAL_ROUTE_PERMISSIONS["/contratos"]).toEqual(["GERENTE"]);
    expect(PORTAL_ROUTE_PERMISSIONS["/usuarios"]).toEqual(["ADMINISTRADOR"]);
    expect(PORTAL_ROUTE_PERMISSIONS["/sync"]).toEqual([
      "ADMINISTRADOR",
      "GERENTE",
    ]);
    expect(PORTAL_ROUTE_PERMISSIONS["/clientes"]).toEqual([
      "VENDEDOR",
      "GERENTE",
      "FINANCEIRO",
    ]);

    expect(isPortalNavItemActive("/clientes", "/clientes")).toBe(true);
    expect(isPortalNavItemActive("/clientes", "/clientes/C0001")).toBe(true);
    expect(isPortalNavItemActive("/clientes", "/novo")).toBe(true);
    expect(isPortalNavItemActive("/pedidos", "/pedido/123")).toBe(true);
    expect(isPortalNavItemActive("/importar", "/revisao")).toBe(true);
    expect(isPortalNavItemActive("/contratos", "/contrato/45")).toBe(true);
    expect(isPortalNavItemActive("/clientes", "/risco")).toBe(false);
  });
});
