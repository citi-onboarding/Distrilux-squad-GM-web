import { describe, expect, it } from "vitest";

import { formatCount, kindLabel, ruleLabel } from "./load-labels";

describe("historical load labels", () => {
  it("names each rule of the load in Portuguese", () => {
    expect(ruleLabel("seller-alias")).toBe(
      "Vendedor por apelido ou outra grafia",
    );
    expect(ruleLabel("duplicate-item")).toBe("Item lançado em dobro");
    expect(ruleLabel("receivable-erp-reconciliation")).toBe(
      "Título de out/2026 em diante ainda não está no ERP",
    );
    expect(ruleLabel("receivable-in-erp")).toBe(
      "Título também no ERP (vale o ERP)",
    );
    expect(ruleLabel("customer-without-code")).toBe(
      "Cliente sem código do ERP",
    );
  });

  it("names an unknown rule by its code", () => {
    expect(ruleLabel("new-rule")).toBe("Outro problema (new-rule)");
  });

  it("names each kind", () => {
    expect(kindLabel("corrected")).toBe("Corrigida");
    expect(kindLabel("discarded")).toBe("Descartada");
    expect(kindLabel("pending")).toBe("Pendente");
  });

  it("writes counts with pt-BR thousands", () => {
    expect(formatCount(15_359)).toBe("15.359");
    expect(formatCount(3)).toBe("3");
  });
});
