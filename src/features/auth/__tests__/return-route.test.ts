import { describe, expect, it } from "vitest";

import {
  buildSignInPath,
  readReturnRoute,
  resolveSignInDestination,
} from "../lib/return-route";

describe("readReturnRoute", () => {
  it.each([
    ["/pedidos", "/pedidos"],
    ["/clientes/C0003", "/clientes/C0003"],
    ["/pedidos?status=Rascunho", "/pedidos?status=Rascunho"],
    ["/pedidos#itens", "/pedidos"],
    ["/sync", "/sync"],
  ])("accepts the portal screen %s as %s", (value, expected) => {
    expect(readReturnRoute(value)).toBe(expected);
  });

  it.each([
    null,
    undefined,
    "",
    "pedidos",
    " /pedidos",
    "https://example.com/pedidos",
    "//example.com/pedidos",
    "/\\example.com/pedidos",
    "/%2F%2Fexample.com",
    "javascript:alert(1)",
    "/rota-inexistente",
    "/entrar",
    "/prototype/design-system",
    "/clientes-x",
  ])("rejects %j", (value) => {
    expect(readReturnRoute(value)).toBeNull();
  });
});

describe("resolveSignInDestination", () => {
  it("opens the requested screen when the role may open it", () => {
    expect(resolveSignInDestination("VENDEDOR", "/pedidos")).toBe("/pedidos");
    expect(
      resolveSignInDestination("GERENTE", "/clientes/C0003?aba=titulos"),
    ).toBe("/clientes/C0003?aba=titulos");
  });

  it("lands on the role home when the requested screen belongs to another role", () => {
    expect(resolveSignInDestination("VENDEDOR", "/usuarios")).toBe("/clientes");
    expect(resolveSignInDestination("ADMINISTRADOR", "/pedidos")).toBe(
      "/usuarios",
    );
  });

  it("lands on the role home without a requested screen or with an address outside the portal", () => {
    expect(resolveSignInDestination("GERENTE", null)).toBe("/painel");
    expect(resolveSignInDestination("FINANCEIRO", "https://example.com")).toBe(
      "/fila",
    );
  });
});

describe("buildSignInPath", () => {
  it("keeps the requested portal screen and its query", () => {
    expect(buildSignInPath({ pathname: "/pedidos", search: "" })).toBe(
      "/entrar?voltar=%2Fpedidos",
    );
    expect(
      buildSignInPath({ pathname: "/pedidos", search: "?status=Rascunho" }),
    ).toBe("/entrar?voltar=%2Fpedidos%3Fstatus%3DRascunho");
  });

  it("keeps nothing for an address that is not a portal screen", () => {
    expect(buildSignInPath({ pathname: "/", search: "" })).toBe("/entrar");
  });
});
