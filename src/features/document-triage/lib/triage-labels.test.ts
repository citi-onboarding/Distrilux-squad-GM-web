import { describe, expect, it } from "vitest";

import {
  discardedNote,
  formatSentAt,
  kindLabel,
  stepLabel,
  stepResult,
} from "./triage-labels";

describe("triage labels", () => {
  it.each([
    ["order", "Pedido"],
    ["contract", "Contrato"],
    ["other", "Outro documento"],
    ["illegible", "Não lido"],
  ] as const)("names the kind %s as %s", (kind, label) => {
    expect(kindLabel(kind)).toBe(label);
  });

  it.each([
    ["classify_document", "Ler e classificar o documento"],
    ["find_customer_by_cnpj", "Buscar cliente pelo CNPJ"],
    ["search_customers_by_name", "Buscar cliente pelo nome"],
    ["find_products_by_code", "Buscar produto pelo código"],
    ["search_products_by_description", "Buscar produto pela descrição"],
  ])("names the step %s as %s", (tool, label) => {
    expect(stepLabel(tool)).toBe(label);
  });

  it("shows an unknown step by its name", () => {
    expect(stepLabel("read_contracts")).toBe("read_contracts");
  });

  it("writes the sending time in Recife", () => {
    expect(formatSentAt("2026-12-11T13:05:00.000Z")).toBe(
      "11/12/2026 às 10:05",
    );
    expect(formatSentAt("2026-12-12T02:30:00.000Z")).toBe(
      "11/12/2026 às 23:30",
    );
  });

  it.each([
    ["order", "Pedido"],
    ["contract", "Contrato"],
    ["other", "Outro documento"],
    ["illegible", "Não lido"],
    ["none", "Nada encontrado"],
    ["P00047, P00002", "P00047, P00002"],
    ["C0001", "C0001"],
    ["constructor", "constructor"],
  ])("writes the step result %s as %s", (summary, text) => {
    expect(stepResult(summary)).toBe(text);
  });

  it.each([
    ["Patrícia Lins", "Descartado por Patrícia Lins em 11/12/2026 às 17:00."],
    [null, "Descartado em 11/12/2026 às 17:00."],
  ] as const)(
    "says who (%s) discarded and when, in America/Recife",
    (by, note) => {
      expect(discardedNote("2026-12-11T20:00:00.000Z", by)).toBe(note);
    },
  );
});
